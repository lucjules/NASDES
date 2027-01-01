# Audit 8 · Les détails : confort et plaisir de jeu (décembre 2026)

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


> Consigne de départ : la liste de l'utilisateur est **une série d'exemples** ; le reste est à trouver.
> Méthode : chaque exemple a été **mesuré dans le jeu** (scripts dans `tools/audit/`), la cause cherchée dans le code,
> puis élargie à toutes les catégories. Rien n'a été changé dans le jeu pour cet audit.

---

## 0. L'essentiel en onze points

1. **L'IA est lente** : même au niveau 100 et avec le meilleur pilote, elle tourne **6 à 9 % moins vite** que le tour optimal en Grand Prix
   et en GT (2,2 s sur un tour de 36 s). Elle freine 20 à 30 m trop tôt, ralentit dans des courbes rapides qui passent à fond, et n'utilise
   que **77 à 87 %** de l'adhérence en virage. En course, avec le trafic, l'écart monte à 13 %. C'est pour ça que personne ne te rattrape.
2. **En qualifications, les IA ne roulent pas** : elles attendent au stand et reçoivent un temps calculé à partir de ce rythme trop lent,
   avec 4 à 4,5 % d'écart entre la pole et le dernier (en F1 : environ 1,5 à 2 %).
3. **Toutes les voitures sont identiques** en course rapide (même vitesse de pointe, adhérence, freinage) : aucune n'est forte en ligne
   droite ou en virage. En carrière, seule une note globale change.
4. **Tendres et moyennes se ressemblent** : 0,2 à 0,4 s d'écart sur 38 s ; en Simulation, les trois gommes chauffent à la même température
   (106–110 °C), au-dessus de la plage idéale des tendres (88 °C), qui perdent ainsi leur avantage.
5. **Les monoplaces glissent plus que les autres** : au clavier, plein braquage, 17 à 19° de dérive pour un Grand Prix contre 14° pour un
   stock-car. Cause : le jeu laisse le volant demander **10 % de rotation de plus que l'adhérence**, et plus la voiture a d'adhérence,
   plus vite la glisse s'installe.
6. **Les virages ne sont pas des virages de F1** : sur les 25 circuits de Grand Prix, **chaque virage est un arc de cercle qui commence d'un
   coup** (le rayon passe de l'infini au rayon final sur 0 m, au lieu de 30 à 80 m sur un vrai circuit), et presque aucun n'est rapide
   (rayon de 150 m ou plus : aucun sur 13 des 16 circuits d'origine). Vu de la mini-carte, le circuit des Collines est un rectangle.
7. **Les secteurs existent mais sont cachés** : en course, le violet (meilleur de tous) n'apparaît que dans le classement plein écran (Tab).
8. **Le DRS existe en Grand Prix, mais il est automatique** : pas de touche, aucun réglage, et le volet de l'aileron ne bouge pas.
9. **Les écuries sont invisibles** : 7 écuries de 3 pilotes en carrière, mais chaque voiture a sa propre livrée ; pas de coéquipier visible,
   pas de classement des constructeurs. L'écurie à soi (patron + coéquipier) existait et a été retirée au lot R5.
10. **Défauts visibles** : numéro à moitié caché sur les trois monoplaces (Grand Prix, Indy, Formule E) ; sept catégories à carrosserie
    fermée ont presque la même silhouette ; une seule forme de tribune (6 couleurs, 3 toits) pour tous les circuits ; pénalités sévères
    et toujours pour la voiture de derrière.
11. **L'intersaison est mal gérée** : l'argent s'accumule sans usage (1,09 million après 5 saisons de Grand Prix), le bilan n'affiche
    pas les gains de la saison, et les améliorations du garage suivent le joueur d'une catégorie à l'autre. On arrive en Grand Prix
    avec 29 km/h de plus que la meilleure IA. Les écuries ne changent jamais de rang, le règlement est tiré au sort chaque année, et
    une « nouvelle génération » de voiture n'est qu'un chiffre, sans nouvelle carrosserie ni nouveau comportement (§ 2.16).

---

## 1. Outils

| Outil | Usage dans cet audit | Statut |
|---|---|---|
| **graphify** (`pip install graphifyy`) | Le CLAUDE.md du projet demande de passer par le graphe du code avant de lire les fichiers. Il n'était pas installé : installé, graphe construit (`graphify update .`, 2 887 nœuds, sans appel à un modèle). `graphify-out/` est ignoré par git. | installé |
| **Banc de l'IA** (`tools/harness/ai-bench.js`) | Écart des IA au tour optimal calculé (`Line.lapTime`), trains, dépassements. | existant |
| **`tools/audit/ia-trace.js`** | Vitesse de l'IA mètre par mètre face au profil optimal : où elle freine pour rien, quelle part de l'adhérence elle utilise. | nouveau |
| **`tools/audit/pneus.js`** | Relais de 10 tours par gomme, en Arcade et en Simulation : temps, usure, température. | nouveau |
| **`tools/audit/glisse.js`** | Braquage « clavier » maintenu à 79, 144 et 234 km/h, sur piste sans bord : dérive maximale, tête-à-queue. | nouveau |
| **`tools/audit/virages.js`** | Forme de chaque virage : rayon, entrée progressive ou brutale, part à rayon constant, virages rapides. | nouveau |
| **`tools/audit/penal.js`** | Pénalités et avertissements donnés pendant des courses simulées. | nouveau |
| **`tools/audit/voitures.js`** | Vitesse de pointe, accélération, freinage et adhérence du joueur face aux IA. | nouveau |

**Recherche sur GitHub : ce qui peut servir ensuite**

- **Simulation de temps au tour quasi statique** : [TUMFTM/laptime-simulation](https://github.com/TUMFTM/laptime-simulation)
  (Python, université technique de Munich) et [pzimbrod/apexsim](https://github.com/pzimbrod/apexsim). Le jeu a déjà sa propre version
  simplifiée (`Line.lapTime`, passes avant/arrière) : c'est elle qui sert de référence ici. Ces projets serviraient à la valider (transferts de
  charge, appui) si on veut aller plus loin.
- **Trajectoire de courbure minimale** : la même équipe publie [global_racetrajectory_optimization](https://github.com/TUMFTM/global_racetrajectory_optimization) ;
  le jeu fait déjà un calcul de ce type (`js/10b-ligne.js`). Pas besoin de l'importer.
- **Modèle de pneus Pacejka en JavaScript** : [aunyks/tread](https://github.com/aunyks/tread) (licence BSD-3). À garder pour plus tard :
  le modèle actuel du jeu est plus simple et suffit pour les corrections proposées ici.
- **Tests automatiques sur GitHub** : [microsoft/playwright-github-action](https://github.com/microsoft/playwright-github-action) et
  `actions/upload-artifact` pour lancer les bancs (`tools/harness`) à chaque push et garder les captures. WebGL en navigateur sans écran
  marche ici ; sur les machines de GitHub, il faudra peut-être `--use-gl=swiftshader`. Proposé en lot I.

---

## 2. Constats et propositions, exemple par exemple

Chaque point : **ce que tu as vu**, **ce que j'ai mesuré**, **la cause**, **ce que je propose**.

### 2.1 « Les pilotes ne sont pas assez rapides, ils freinent là où il n'y a pas besoin »

**Mesuré** (tour lancé, pilote seul, `ai-bench.js` et `ia-trace.js`) :

| Course | Niveau 50 | Niveau 100 (meilleur pilote) | Adhérence utilisée en virage (médiane) |
|---|---|---|---|
| Grand Prix · Collines | +11,3 % | +6,2 % | 81 % |
| Grand Prix · Vallon | +10,2 % | +6,9 % | 77 % |
| Grand Prix · Ville de nuit | — | +8,8 % | 85 % |
| GT · Collines | — | +6,1 % | 87 % |
| Monoplaces · ovale | +6,8 % | +6,3 % | — |

- Sur les circuits routiers, l'IA **commence à freiner 20 à 30 m trop tôt**, à 5 endroits par tour. Exemple à Collines (s = 2 490 m) :
  315 → 277 km/h alors que le tour optimal passe à 327 km/h, dans une courbe de 217 m de rayon.
  À s = 1 540 m, elle freine de 305 à 275 km/h dans une courbe de **1 082 m** de rayon, qui se passe à fond.
- Le temps se perd partout : 0,15 à 0,25 s par tranche de 100 m.
- En course (150 s, 20 voitures) : meilleur tour médian à 44,9 s contre 37,8 s seul. Les IA roulent en **trains** (2 400 à 2 900
  voitures-secondes par course dans des files d'au moins 4 voitures à moins d'une seconde).
- Sur l'ovale des monoplaces, la corrélation entre le talent d'un pilote et sa place à l'arrivée n'est que de 0,12 : le classement final
  est presque tiré au sort.

**Cause** (`js/10-ai.js`, `speedLimit`) : marge de virage plafonnée à 0,94 sur la ligne, freinage prévu à 53 à 83 % du freinage de la
voiture, et un mélange « ligne de course / couloir » qui fait voir à l'IA un rayon plus serré que le vrai dans les courbes rapides.
Sur routier, ces marges s'additionnent à chaque virage.

**Proposition** : niveau 100 à moins de 1,5 % du tour optimal, niveau 50 vers 4 %.
- Marge de virage : 0,97 à 0,99 au niveau 100.
- Freinage prévu : 85 à 95 % du freinage de la voiture.
- Supprimer les freinages dans les courbes de plus de 200 m de rayon.
- `ia-trace.js` sert de banc de réception : aucun freinage où l'optimal ne freine pas.
- Contre les trains : un vrai bonus d'aspiration et des voitures qui ne se ressemblent pas (§ 2.3).

### 2.2 « En qualifications, il y a un écart énorme »

**Mesuré** (`js/15zzy-qualifs.js`, `genLaps`) :
- **Les IA ne roulent pas pendant la séance.** Pendant que tu fais ton tour, la piste est vide. Leurs temps sont tirés d'une formule :
  `référence × (1 + 0,045 × (1 − talent)) / rythme`, ± 0,4 %, et une faute de +1 à 3 % une fois sur 14.
- La référence est le tour d'une IA seule au niveau 100. Elle hérite donc de son retard de 6 à 9 % sur routier.
- Résultat : un bon tour du joueur prend la pole avec des secondes d'avance. Entre la pole et le dernier, les IA s'étalent sur **4,1 à 4,5 %**
  (1,4 à 2,1 s sur des tours de 30 à 45 s). En F1, les 20 voitures tiennent en 1,5 à 2 %.

**Proposition** :
1. Corriger le rythme de l'IA (§ 2.1) : la référence suit.
2. Faire **rouler les IA pendant la séance** : tours de sortie, tours lancés et retours au stand, comme en course. Ça donne du trafic et
   des tours gâchés, et on voit les temps tomber en direct.
3. Écart réglable par catégorie : 1,5 à 2 % en Grand Prix, plus large en kart ou en catégories pour rire.
4. L'écart vient surtout de la voiture (force de l'écurie, § 2.3), un peu du pilote.

### 2.3 « Si je suis premier en qualif, aucune voiture ne peut me rattraper » · « des voitures plus rapides en ligne droite, d'autres en virage »

**Mesuré** (`voitures.js`) : en course rapide, **la voiture du joueur et les 19 autres sont identiques** (Grand Prix : 348 km/h,
accélération 15,4 m/s², freinage 32,6 m/s², adhérence 31,9 m/s²). Le réglage `AIProg.equal` est voulu (« hors carrière : même voiture
pour tous »). En carrière, une note globale par écurie fait varier les quatre valeurs ensemble.

**Proposition : un « concept » de voiture par écurie.** La physique a déjà tout ce qu'il faut : vitesse de pointe, accélération,
appui aérodynamique (qui ne compte qu'à haute vitesse), adhérence mécanique (qui compte surtout dans les virages lents) et freinage.

| Concept | Ligne droite | Virages rapides | Virages lents | Exemple de réglage |
|---|---|---|---|---|
| Faible traînée | ++ | − | = | pointe +2 %, appui −10 % |
| Gros appui | − | ++ | = | appui +12 %, pointe −2 % |
| Mécanique | = | = | ++ | adhérence de base +4 %, appui −5 % |
| Motricité | + (sorties) | = | + | accélération +5 %, pointe −1 % |
| Freins | = | = | + | freinage +6 % |

- Chaque écurie a deux qualités et un défaut, affichés sur sa fiche (« forte en ligne droite, faible dans les virages lents »).
- Selon le circuit, l'ordre change : la plus rapide aux Collines (circuit lent) n'est pas la plus rapide aux Trois Vallées (circuit rapide).
- Une option « voitures identiques » reste disponible pour qui veut l'égalité.

### 2.4 « Je ne sens pas la différence entre les tendres et les moyennes »

**Mesuré** (`pneus.js`, Grand Prix aux Collines, 10 tours par gomme) :

| | 1er tour | 5e tour | 10e tour | Usure au 10e | Température |
|---|---|---|---|---|---|
| Tendres | 37,53 | 39,68 | 40,33 | 100 % (dès le 7e) | Arcade 88 · Simulation 106–110 °C |
| Moyennes | 37,92 | 39,29 | 40,86 | 100 % | Arcade 95 · Simulation 106–110 °C |
| Dures | 38,22 | 39,14 | 40,81 | 95 % | Arcade 102 · Simulation 105–111 °C |

- L'écart neuf entre tendres et moyennes est de **0,39 s en Arcade** (1 %) et de **0,21 s en Simulation** (0,55 %).
- En Simulation, la chauffe ne dépend pas de la gomme : les trois montent à 106–110 °C. C'est 20 °C au-dessus de la plage idéale des
  tendres (88 °C), qui perdent ainsi la moitié de leur avance.
- L'usure est rapide et linéaire, environ +0,5 s par tour, et sans « falaise ». Au 6e tour, toutes les gommes se valent.

**Proposition** :
- Écarter les gommes : tendres +6 %, dures −4 % d'adhérence. Ça donne environ 0,8 s par tour entre chaque gomme, une différence qu'on sent.
- Une chauffe propre à chaque gomme : les tendres chauffent vite et sortent de leur plage si on les maltraite ; les dures sont lentes à
  monter en température.
- Une usure qui garde la gomme bonne longtemps puis la fait chuter d'un coup (la falaise) vers 70 %.
- Durées visées : tendres 1, moyennes 1,6, dures 2,3.
- Montrer l'effet : couleur de la gomme et usure sur la tour de classement, et un message de l'ingénieur à l'approche de la falaise.

### 2.5 « Les monoplaces dérapent tout le temps, alors qu'il y a une adhérence de fou »

**Mesuré** (`glisse.js`, montée du clavier jusqu'au plein braquage, gaz pour garder la vitesse, piste sans bord) :

| Catégorie | 79 km/h | 144 km/h | 234 km/h |
|---|---|---|---|
| Grand Prix | 18,9° (> 6° en 1,2 s) | 13,0° | 10,3° |
| Monoplaces (Indy) | 17,3° | 11,1° | 8,1° |
| Formule électrique | 18,1° | 11,5° | 8,0° |
| GT | 16,3° | 9,9° | 6,7° |
| Stock-car | 14,3° | 8,3° | 5,4° |

Pour comparer, l'IA ne dépasse jamais 1,5° de dérive. Une vraie monoplace pousse de l'avant (sous-vire) quand on lui demande trop dans
un virage lent ; elle ne part pas de l'arrière.

**Cause** (`js/05-car.js`, `stepCar`) :
- Le taux de rotation visé est plafonné à **1,1 × l'adhérence** : au plein braquage, la voiture tourne 10 % plus vite que ce que les
  pneus tiennent, et l'écart se transforme en glisse.
- Ce surplus est proportionnel à l'adhérence. La voiture qui en a le plus glisse donc le plus vite.
- En virage lent, l'appui d'un Grand Prix tombe à 85 % : c'est là qu'il glisse le plus.
- Le clavier atteint le plein braquage en 0,3 à 0,6 s.
- Il n'y a aucune aide de stabilité ou d'antipatinage, seulement la tenue de couloir et la protection de virage.

**Proposition** :
- Pour les voitures à gros appui, plafonner la rotation à 0,97–1,0 × l'adhérence. Le braquage en trop élargit la trajectoire (sous-virage)
  au lieu de faire partir l'arrière.
- Seuil de décrochage propre à chaque catégorie : il reste bas pour le drift et la terre battue.
- Braquage maximal qui diminue avec la vitesse pour le clavier et le tactile.
- Aides au choix, comme dans les jeux de F1 : stabilité (non, moyenne, complète) et antipatinage. But mesurable avec `glisse.js` : moins
  de 6° de dérive au plein braquage pour une monoplace.

### 2.6 « Les virages ne sont pas réalistes pour la catégorie »

**Mesuré** (`virages.js`, les 25 circuits de Grand Prix) :
- **Tous les virages sont des arcs de cercle sans raccordement.** La courbure passe de 0 à son maximum sur 0 m : 9 virages sur 9 aux
  Collines, 18 sur 18 aux Trois Vallées. Sur un vrai circuit, la courbure monte progressivement sur 30 à 80 m (courbe de raccordement,
  dite clothoïde). Sans elle, le volant doit passer d'un coup de 0 au braquage du virage. C'est sans doute ton « ça tourne un peu,
  puis d'un coup fortement ».
- **Une seule famille de rayons** : sur les 16 circuits d'origine, presque tous les virages font de 15 à 120 m de rayon, et 13 n'ont
  **aucun virage rapide** (rayon de 150 m ou plus). Une F1 y passe donc presque tous ses virages entre 100 et 180 km/h. Les neuf circuits
  de Grand Prix ajoutés en décembre en ont 0 à 3.
- Plusieurs tracés sont des formes simples : le circuit des Collines est un rectangle aux angles arrondis sur la mini-carte.

**Proposition** :
1. Ajouter les raccordements dans le constructeur de piste, d'une longueur qui dépend du rayon : 20 m pour une épingle, 60 à 80 m pour une
   courbe rapide. Ça change la sensation sur tous les circuits d'un coup, sans retoucher les tracés.
2. **Règles de tracé par catégorie**, vérifiées par `virages.js`. Un circuit de Grand Prix doit avoir :
   - 2 ou 3 épingles (rayon 15 à 25 m) ;
   - 3 à 5 virages moyens (50 à 120 m) ;
   - 3 à 5 virages rapides (150 à 400 m) ;
   - 1 ou 2 courbes à fond ;
   - une ligne droite de 700 m ou plus pour le DRS.

   Le karting reste serré, les ovales gardent leur dévers.
3. Retoucher les tracés du Grand Prix qui sont des rectangles (Collines, Vallon) et ajouter des circuits de Grand Prix vraiment rapides.

### 2.7 « Voir qui a le meilleur temps par secteur, comme dans un jeu de F1 »

**Existant** :
- Les 3 secteurs sont chronométrés pour chaque voiture (tiers de la distance, lot R1).
- En qualifications, le bandeau colore tes secteurs : violet pour le meilleur de tous, vert pour ton meilleur, rouge pour plus lent.
- En course, les secteurs et le violet n'existent **que dans le classement plein écran** (Tab maintenu, ou ⤢).
- Il n'y a pas d'annonce « meilleur tour ».

**Proposition** :
- Encart « chronos » : meilleur S1, S2, S3 avec le nom du pilote (en violet), meilleur tour et son pilote, tour idéal (somme des meilleurs
  secteurs).
- Tes secteurs colorés en direct pendant la course aussi : violet, vert, et jaune au lieu de rouge, comme à la télé.
- Annonce « MEILLEUR TOUR : #12 Brunel 1:21.456 » et marque violette sur la tour de classement.
- Colonne au choix sur la tour : écart, dernier tour ou secteurs.

### 2.8 « Le DRS, avec une touche, et tout paramétrable »

**Existant** (`js/15n-race.js`, Grand Prix seulement) :
- 3 zones au plus : les plus longues lignes droites, d'au moins 220 m.
- Détection 150 m avant l'ouverture : moins d'une seconde derrière la voiture de devant, à partir du 3e tour.
- Ouverture **automatique**, fermeture au premier freinage.
- Effet : +1,5 m/s² de poussée. Le repère « DRS » s'affiche à l'écran, mais **le volet de l'aileron ne bouge pas** (c'est noté dans le code).

**Proposition** :
- Réglage « DRS » : automatique, à la touche (le joueur appuie, l'IA décide seule) ou désactivé.
- Une touche réassignable, un bouton de manette et une zone tactile.
- Paramètres :
  - écart à la détection, de 0,5 à 1,5 s ;
  - tour d'activation ;
  - nombre de zones ;
  - longueur minimale d'une zone ;
  - force de l'effet ;
  - actif sous la pluie ou non ;
  - catégories concernées.
- Le volet s'ouvre pour de vrai.
- Trois états affichés : disponible (gris), autorisé (vert), ouvert (vert plein).
- Pour les monoplaces d'ovale : un « push-to-pass » avec un nombre de secondes par course (la Formule E a déjà son mode attaque).

### 2.9 « Je ne vois pas d'écurie, un seul pilote par écurie, alors qu'il en faudrait deux »

**Existant** (`js/13b-meta.js`) :
- En carrière, 7 écuries (Apex, Volta, Kestrel, Orbit, Nordik, Zénith, Delta) de **3 pilotes**, attribués par numéro.
- En course, **chaque IA a sa propre livrée** (`LIVERIES`, 29 couleurs) : rien ne relie deux coéquipiers. Seul le joueur prend les couleurs
  de son écurie sous contrat.
- Pas de classement des constructeurs. Les consignes d'équipe existent.

**Proposition** :
- **Deux pilotes par écurie**, comme en F1 : 10 écuries pour une grille de 20 en Grand Prix. Pour les autres catégories, le nombre
  d'écuries suit la taille du plateau.
- Les deux voitures d'une écurie ont la même livrée (numéro et casque différents) et un repère de couleur sur la tour de classement.
- Un classement des constructeurs.
- Un vrai duel entre coéquipiers : comparatif en qualif et en course, messages radio, consignes.
- Même sans carrière, la course rapide utilise les écuries.

### 2.10 « Être manager de l'équipe, ou choisir un des deux pilotes »

Trois formules possibles (à décider, voir § 5) :

| Formule | Ce qu'on fait | Pour | Contre |
|---|---|---|---|
| A. Pilote seul (actuel) | On signe dans des écuries, on monte les catégories | Simple, déjà fait | On ne choisit pas son coéquipier |
| **B. Pilote-patron (recommandé)** | On crée son écurie, on choisit **son** coéquipier, le budget, le développement et les sponsors ; on pilote toujours **sa** voiture | La formule d'écurie à soi des jeux de F1 ; une grande partie existe déjà (développement, bureau, offres, contrats) ; l'ancienne écurie à soi (`owner`, `mate`) est encore lue dans les sauvegardes | Plus de menus à faire |
| C. Manager pur | On ne pilote pas : on dirige deux pilotes | Original | Ce n'est plus un jeu de course : à éviter ici |

Tu disais « on choisirait un seul pilote pour tout » : c'est la formule B, avec un choix fait une fois au début. Le joueur est le pilote n° 1,
et on peut prendre le volant de l'autre voiture pour une course isolée.

### 2.11 Marques réelles (Red Bull, Ferrari…)

**Réponse franche : non, même dans un jeu gratuit.** Les noms et logos des écuries sont des marques déposées. Les jeux de F1 officiels
paient des licences : les mentions légales de F1 23 citent les marques de Red Bull et Haas « utilisées sous licence ». Les règles de F1
pour les fans autorisent un usage éditorial, pas un jeu construit sur l'identité des écuries. La gratuité ne change rien. Un nom
détourné mais reconnaissable (« Red Buff ») est risqué aussi : c'est justement ce que les propriétaires de marques attaquent.

**Proposition** :
- Garder des écuries inventées, avec une vraie identité chacune : nom, couleurs, concept de voiture (§ 2.3), histoire.
- Ajouter un **éditeur d'écuries** : chaque joueur peut renommer les écuries et repeindre leurs voitures sur son appareil, et partager
  ses réglages par code, comme pour les livrées. Le jeu ne distribue aucune marque ; c'est la solution courante des jeux non officiels.
- Sources :
  - [règles de F1 pour les fans](https://www.formula1.com/en/toolbar/guidelines.html) ;
  - [mentions légales de F1 23](https://codemasters.helpshift.com/hc/en/3-f1-mobile-racing/faq/42-f1-23-legal-credits) ;
  - [analyse de la propriété intellectuelle en F1](https://www.clarkewillmott.com/news/intellectual-property-rights-for-f1/).
- Ce n'est pas un avis juridique : pour un projet commercial, il faudrait un avocat.

### 2.12 « Pas assez de diversité de stades »

**Existant** (`js/04-world.js`, `TRACK_STYLES`) : **une seule forme de tribune**, des gradins le long de la piste, avec 6 jeux de couleurs
et 3 formes de toit choisis d'après le nom du circuit. Seuls le stade de derby et quelques circuits spéciaux ont leur arène.

**Proposition** : un catalogue de 10 types, choisis selon le genre du lieu (autodrome moderne, circuit de campagne, urbain, ovale, karting).
1. Tribune principale couverte, avec loges, tour de chronométrage et passerelle au-dessus de la piste.
2. Gradins en béton à ciel ouvert.
3. Tribunes temporaires en tubes et planches (circuits urbains, terre battue).
4. Tribune en virage, incurvée, qui suit la courbe.
5. Talus d'herbe avec le public assis, des parasols et des camping-cars (campagne).
6. Tribune à deux étages, avec écran géant.
7. Fer à cheval de stade (ovales courts, derby, arène).
8. Façades et balcons d'immeubles avec du public (urbain).
9. Club au-dessus des stands, terrasses VIP.
10. Grande roue et fête foraine derrière les tribunes (le « Huit de la Foire »).

### 2.13 « Les numéros : parfois des pièces sont par-dessus »

**Mesuré** (captures des 22 catégories, `tools/harness/disciplines.js`) :
- **Grand Prix, Indy et Formule E : le numéro est collé sur le ponton, à moitié caché par le cockpit.**
- Hypercar : la prise d'air chevauche le numéro.
- Cause : les numéros sont posés à trois endroits fixes (deux portières, le toit) avec un réglage par carrosserie, sans vérifier que rien
  ne passe devant.

**Proposition** :
- Points d'ancrage propres à chaque carrosserie. Monoplaces : nez, capot moteur, dérives de l'aileron arrière. Voitures fermées : portières
  et toit.
- Un banc qui rend la voiture sous 8 angles et mesure la part visible de chaque numéro (moins de 90 % : erreur), y compris avec la livrée
  la plus chargée.

### 2.14 « Des pénalités un peu bizarres »

**Mesuré** (`penal.js`, 10 courses de 4 min, 5 catégories) : **l'IA n'a reçu aucune pénalité** (2 avertissements au total). Les pénalités
bizarres viennent donc des règles appliquées au joueur.

**Ce que disent les règles** (`js/15c-rules.js`, `15o-rules2.js`, `15zw-monoplaces.js`) :
- Contact : la voiture de derrière est **toujours** fautive dès qu'elle a 2,5 m de retard. Rien ne compte ni le coup de frein de celle de
  devant ni l'effet domino. Deux chocs à plus de 40 km/h de vitesse d'impact, même contre deux voitures différentes, valent une pénalité.
  Combiné aux freinages trop précoces de l'IA (§ 2.1), le joueur percute l'arrière d'une IA qui freine là où rien ne l'exige, et c'est lui
  qui est puni.
- Hors monoplaces (GT, stock-car, endurance…), **toute** faute vaut un passage par les stands, y compris 4 sorties de piste. Une pénalité
  non faite en 3 tours **coûte un tour entier**.
- Monoplaces, kart et rallycross : 5 ou 10 s, plus cohérent.

**Proposition** :
- Partout des pénalités en secondes, selon la gravité : 5 s, 10 s, passage par les stands, stop-and-go.
- Limites de piste : 3 avertissements puis 5 s.
- Pour les contacts, un « commissaire » qui regarde qui était devant ou à côté, qui a changé de ligne et qui a freiné anormalement tôt.
  Pas de pénalité pour un choc subi.
- Pénalité non faite : +30 s au temps, pas un tour.
- Un écran « décision des commissaires » avec le ralenti de l'incident, branché sur les repères du replay.
- Les mêmes règles pour l'IA, qui doit pouvoir être punie.

### 2.15 Trouvé en plus : des catégories qui se ressemblent

- Sur les gros plans, **GT, Hypercar, stock-car, late model, rétro, drift et super-modifiés ont presque la même silhouette** : coin plat,
  écope de toit, mêmes proportions. Seules les monoplaces, le kart, le camion, le monster, la tondeuse et les voitures de terre se
  distinguent.
- Proposition : une carrosserie propre à chaque catégorie, avec un gabarit vérifié par le banc des fiches (`fiches.js`) :
  - stock-car haut et carré ;
  - GT basse et longue ;
  - Hypercar avec une dérive dorsale ;
  - rétro aux formes rondes ;
  - drift en coupé de série élargi.

---

### 2.16 « Entre les saisons de carrière : comment c'est fait, l'argent qui reste, les améliorations » · « de nouvelles générations dans la même catégorie »

Mesure : `tools/audit/intersaison.js`. Le jeu simule seul des carrières de 5 saisons dans quatre catégories (karting, stock-car, GT, Grand Prix).
Chaque catégorie est jouée par deux pilotes types :
- « fort » : il monte dès qu'on le lui propose et achète au garage dès qu'il le peut ;
- « moyen » : il reste dans sa catégorie et n'achète rien.

Au départ de chaque saison, le script relève l'argent, le garage, la recherche, la force des écuries et la voiture face au plateau. À la fin, il relève le bilan, le règlement, les offres et le texte de l'écran.

**Comment ça se passe aujourd'hui**, dans l'ordre, une fois la finale terminée :
1. résultats et interview ;
2. **écran de bilan** : prime, contrat du sponsor, prime de promotion, total, solde, division suivante, nouveau contrat, rival, classement final ;
3. **panneau des offres d'écuries** ;
4. **panneau « Sponsor de saison »**, avec trois sponsors au choix ;
5. récit (« Promotion ! », puis « Les écuries s'intéressent à toi ») ;
6. QG, avec 20 messages non lus.

En coulisses, plusieurs choses changent sans que le joueur le voie :
- le nouveau règlement tombe ;
- les pilotes adverses vieillissent, prennent leur retraite ou changent d'écurie ;
- la force des écuries est retirée au sort.

**Ce qui ne va pas (mesuré)**

| Constat | Mesure |
|---|---|
| **L'argent ne sert plus à rien** | En Grand Prix, le pilote « fort » a rempli tout son garage (5 améliorations sur 5 partout) dès la 2e saison. Ensuite, l'argent s'accumule sans usage : **168 000 € à la 3e saison, 1,09 million à la 5e**. Le pilote « moyen », qui n'achète rien, a 266 000 € à la 5e saison. Rien d'autre ne s'achète : voitures, R&D et dépenses de course ont été retirées au lot R5. |
| **Le bilan ne montre pas l'argent de la saison** | L'écran affiche « TOTAL +9 600 € » (primes de fin de saison), alors que le solde est passé de 5 500 € à 152 660 €. Les gains des courses (de 6 000 à 19 000 € par course en Grand Prix, selon la place) n'apparaissent nulle part : il n'y a ni recettes, ni dépenses, ni comparaison avec la saison d'avant. |
| **Les améliorations du garage font boule de neige** | Ce sont elles qui comptent le plus. Garage rempli : **391 km/h contre 378 de moyenne pour les IA** (386 au mieux) en Grand Prix, saison 3. En stock-car : 298 contre 287. Le pilote fort finit **1er cinq saisons sur cinq** en Grand Prix. |
| **Elles suivent le pilote d'une catégorie à l'autre** | Les améliorations achetées en karting, où elles coûtent peu, arrivent intactes en Formule régionale, en Formule E puis en Grand Prix. Arrivé en Grand Prix avec un garage rempli : **386 km/h et 34,4 d'adhérence, contre 357 et 33,3 pour la meilleure IA**. Les niveaux de recherche (moteur 2 gagné en karting) suivent aussi, même quand le joueur change d'écurie. |
| **Les écuries ne bougent pas** | L'écurie du joueur reste 6e sur 7 pendant 5 saisons, même avec 5 titres de suite (force de 0,42, puis 0,38, 0,41, 0,43 et 0,42). La hiérarchie est presque figée : chaque saison, la force revient de 20 % vers sa valeur de départ, plus un tirage au sort. L'écart entre la meilleure et la moins bonne écurie saute pourtant au hasard d'une saison à l'autre : de 0,11 à 0,72. |
| **Un champion n'est jamais 1er pilote d'une grande écurie** | Les écuries fortes (force de 0,6 ou plus) ne proposent que la place de 2e pilote (code : `13g-pilote.js`, offres). Cinq fois champion, le pilote fort ne reçoit que des offres de 2e pilote chez les deux meilleures écuries. |
| **Le règlement est tiré au sort chaque année** | Exemples : Grand Prix, « plafond budgétaire » deux saisons de suite ; stock-car, « voiture nouvelle génération » trois fois en cinq saisons ; GT, « aéro limitée » quatre fois en cinq. Aucun cycle (des années stables puis un grand changement), aucune annonce à l'avance : le règlement arrive après la saison, dans un message parmi 20. |
| **La « nouvelle génération » n'est qu'un chiffre** | En stock-car, la voiture nouvelle génération retire la moitié des évolutions du châssis, et c'est tout : même carrosserie, même comportement, même vitesse. Les autres catégories n'en ont pas. |
| **Le bilan cache ce que le jeu a calculé** | Le jeu calcule le duel avec le coéquipier, le passage de 1er à 2e pilote, l'objectif de l'écurie et l'offre de la catégorie au-dessus (`Pilote.endSeason`), mais l'écran de bilan n'en montre rien. Il ne donne pas non plus de classement des constructeurs. |
| **Les écrans sont dans le désordre** | Le récit « Les écuries s'intéressent à toi, prends le temps de choisir » arrive **après** le panneau des offres. |
| **Il y a deux sortes de sponsors** | Le bilan annonce un « Nouveau contrat » de sponsor déjà choisi par le jeu, puis le panneau suivant demande de choisir un « Sponsor de saison » parmi trois. |
| **Les primes des sponsors ignorent la catégorie** | En karting, l'objectif du sponsor rapporte 1 500 à 2 500 €, contre 150 à 700 € pour le championnat. Les primes suivent la division, pas l'économie de la catégorie. |
| **Il n'y a pas de pré-saison** | Rien ne résume ce qui change : règlement, transferts, retraites, nouveaux pilotes, hiérarchie des écuries, nouvelle voiture. Le joueur part de la manche 1 avec 20 messages. |

**Proposition : une vraie intersaison**, en cinq écrans courts qu'on peut tous passer :
1. **Bilan sportif** :
   - classement pilotes et constructeurs ;
   - duel avec le coéquipier en qualifications et en course ;
   - objectif de l'écurie, réussi ou non ;
   - statut de 1er ou 2e pilote, avant et après.
2. **Bilan financier** :
   - recettes de la saison : salaire, gains en course, primes de fin de saison, sponsor ;
   - dépenses et solde ;
   - comparaison avec la saison d'avant.
   Le « TOTAL » trompeur disparaît.
3. **Contrats** : offres d'écuries et sponsor de saison sur **un seul** écran, avec l'explication avant le choix et un seul système de sponsor.
4. **Ce qui change** :
   - le règlement de la saison suivante, annoncé une saison à l'avance s'il est gros ;
   - la nouvelle hiérarchie des écuries ;
   - les transferts, les retraites et les nouveaux pilotes ;
   - la nouvelle voiture.
5. **Pré-saison** :
   - présentation de la voiture ;
   - une séance d'essais d'hiver facultative, qui donne des points de développement ;
   - les objectifs fixés par l'écurie.

**L'argent et les améliorations** :
- **La voiture appartient à l'écurie.** Les améliorations du garage restent attachées à la catégorie et à l'écurie.
  - En changeant de catégorie, on repart avec la voiture de la nouvelle écurie.
  - En changeant d'écurie, on prend sa voiture : on ne garde ni le garage ni les niveaux de recherche.
- **Chaque saison est une nouvelle voiture**, avec une partie de l'acquis conservée : 60 % en règlement stable, beaucoup moins lors d'une nouvelle génération.
- **L'argent du pilote sert à lui-même**, avec un coût qui suit la catégorie :
  - préparation physique et simulateur, qui font gagner un peu de régularité ;
  - un agent, qui obtient de meilleures offres ;
  - casque et livrée (cosmétique) ;
  - **acheter une place** dans une meilleure écurie (le « volant payant ») ;
  - plus tard, financer **son écurie** (formule B, § 2.10).
- **Des gains à l'échelle de la catégorie** : primes de sponsor et gains en course multipliés par l'économie de la catégorie, pour que le karting ne rapporte pas plus que son championnat.
- **Des offres méritées** : un pilote champion reçoit une offre de 1er pilote d'une grande écurie. Ses résultats font aussi monter la force de son écurie (plus de points de développement, de meilleurs ingénieurs).

**Les générations de voitures** (ta demande) :
- **Chaque catégorie suit un cycle**, par exemple trois à cinq saisons stables, puis une nouvelle génération **annoncée une saison à l'avance**. Pendant la dernière saison, chaque écurie choisit entre développer la voiture actuelle et préparer la suivante, ce qui fait un vrai choix de stratégie.
- **Une nouvelle génération se voit et se sent.** Ce sont des chiffres inventés, à régler :
  - Grand Prix : génération à effet de sol (voiture plus large, plus d'appui, moins sensible au sillage), puis génération « hybride légère » (plus de puissance électrique, moins d'appui) ;
  - Formule E : chaque génération plus puissante et plus légère, avec un nez différent ;
  - stock-car : génération « châssis commun » plus carrée et plus stable ;
  - GT et Hypercar : nouvelle balance de performance et nouvelle silhouette.
  Chaque génération a sa **carrosserie** (variante de la même catégorie), son **appui**, sa **puissance**, sa **masse**, son **usure des pneus**, et un nom inventé.
- **La hiérarchie est rebattue** : toutes les écuries perdent une grande partie de leur acquis, et une écurie moyenne peut tomber juste. Ce sont les saisons où tout est possible.
- **Les anciennes générations restent jouables** en course rapide et au musée (« Vitrine »).
- **Le banc `intersaison.js` sert de critère de réception** :
  - après 5 saisons, l'argent a encore un usage ;
  - aucune amélioration ne passe d'une catégorie à l'autre ;
  - la voiture du joueur n'a jamais plus de 2 % d'avance sur la meilleure IA à garage égal ;
  - un champion reçoit au moins une offre de 1er pilote ;
  - une génération sur un cycle complet.

---

## 3. Trouvé en plus, dans le même esprit

- **Personne en piste en qualifications** (§ 2.2) : c'est le plus gros manque d'immersion d'un week-end de course.
- **Usure trop rapide sur une course courte** : toutes les gommes sont au bout en 6 à 10 tours. La stratégie se réduit à « s'arrêter tôt ».
- **Le volet du DRS ne bouge pas**, et le DRS n'existe qu'en Grand Prix.
- **Le résultat sur ovale est presque aléatoire** : corrélation de 0,12 entre talent et place en monoplaces d'ovale.
- **L'écurie à soi a disparu au lot R5**, alors que sa sauvegarde est encore lue (`legacy.owner`). C'est une base pour la formule B.
- **Le son (lot 14) n'a jamais été fait** : un moteur par catégorie, le bruit du DRS, des gommes qui crissent selon la dérive.
- **Aucune aide de stabilité ni d'antipatinage**, alors que ce sont les premiers réglages qu'un joueur de jeu de F1 cherche.
- **Les secteurs du joueur ne sont colorés qu'en qualifications.**

---

## 4. Plan proposé (par lots, le plaisir de jeu d'abord)

| Lot | Contenu | Taille | Pourquoi d'abord |
|---|---|---|---|
| **A. Rythme** | IA plus rapide (§ 2.1), IA qui roulent en qualifs et écarts réalistes (§ 2.2), concepts de voitures et deux pilotes par écurie (§ 2.3, 2.9) | gros | Le cœur du problème : une course où l'on se bat |
| **B. Conduite** | Monoplaces qui ne glissent plus (§ 2.5), aides stabilité et antipatinage, pneus qui se sentent (§ 2.4) | moyen | Ce qu'on ressent à chaque virage |
| **C. Circuits** | Raccordements des virages, règles de tracé par catégorie, retouche des circuits de Grand Prix (§ 2.6) | moyen | Transforme tous les circuits d'un coup |
| **D. Informations** | Encart des chronos et secteurs en course, annonce du meilleur tour (§ 2.7), DRS à la touche et réglable avec un volet qui s'ouvre (§ 2.8) | moyen | Ce que tu as demandé en premier |
| **E. Règles** | Pénalités en secondes, commissaires, écran de décision (§ 2.14) | moyen | Fin des pénalités incompréhensibles |
| **F. Visuel** | Numéros visibles et leur banc (§ 2.13), carrosseries propres à chaque catégorie (§ 2.15), 10 types de tribunes (§ 2.12) | gros | Le jeu paraît plus riche |
| **G. Écurie** | Formule pilote-patron (§ 2.10) et éditeur d'écuries (§ 2.11) | gros | Après le lot A, qui crée les écuries à deux pilotes |
| **H. Son** | Le lot 14 | moyen | |
| **J. Intersaison** | Les cinq écrans de l'intersaison, la voiture à l'écurie et la nouvelle voiture chaque saison, l'argent du pilote, les offres méritées, les générations de voitures (§ 2.16) | gros | La carrière tient sur la durée : chaque saison apporte quelque chose de neuf |
| **I. Outils** | Bancs lancés sur GitHub à chaque push, avec les captures conservées | petit | Évite de casser le jeu, comme lors de la fusion des lots 12 et 13 |

Chaque lot se termine par ses bancs : ceux de `tools/audit` servent de critères de réception, avec des seuils écrits dans le lot.

---

## 5. Décisions qui te reviennent

1. **Écurie** : formule B (pilote-patron, recommandée), A (rester comme aujourd'hui) ou C (manager pur) ?
2. **Marques** : d'accord pour des écuries inventées plus un éditeur qui permet à chacun de les renommer chez soi ?
3. **DRS par défaut** : automatique (comme aujourd'hui) ou à la touche ?
4. **Ordre des lots** : je propose A, B, C, D d'abord, puis J (intersaison). Tu veux autre chose en tête ?
5. **Générations** : un cycle de 3 à 5 saisons par catégorie, avec une génération annoncée un an à l'avance. Ça te va ?

---

## Avancement

Plan validé le 19 décembre 2026 : tout faire, un lot à la fois. Les choix recommandés au § 5 servent de décisions.

### Lot 0 · Départs (demandé en plus : « je pars beaucoup plus vite », « je dois vraiment attendre les feux »)

**Cause mesurée** avec `tools/audit/depart.js` :
- avec les feux « bloqués » (le réglage par défaut), garder l'accélérateur enfoncé pendant les feux faisait partir à l'instant exact de
  l'extinction : 0,1 s, contre 0,42 à 0,8 s pour les IA ;
- depuis la pole, cela donnait 14 m d'avance à 2 s et 45 à 53 m à 20 s ;
- en feux « libres », un départ anticipé de 0,3 s passait sous le seuil de détection (0,9 m).

**Ce qui a changé** :
- **Feux réalistes par défaut**, pour toutes les sauvegardes (une fois) :
  - il faut attendre soi-même l'extinction ; un départ anticipé est un faux départ pénalisé ;
  - **frein + gaz** : la voiture reste sur place en gardant ses tours, on lâche le frein à l'extinction ;
  - détection d'un mouvement dès 0,25 m.
- **Feux assistés** (au choix dans les réglages) : la voiture attend l'extinction. Garder l'accélérateur enfoncé fait partir avec 0,3 s de
  retard (un temps de réaction moyen) ; accélérer après l'extinction fait partir au vrai temps de réaction.
- **Procédure** : un feu par seconde, puis extinction entre 0,2 et 2,8 s après le 5e.
- **Portique des feux** : à l'écran (5 colonnes de 2 feux) et sous le portique de la ligne, face à la grille. Il passe au vert au drapeau
  vert d'un départ lancé.
- **Temps de réaction affiché** après le départ : « Départ canon », « Bon départ », « Départ correct » ou « Départ lent ».
- **Réaction des IA** : comme un pilote, de 0,16 à 0,38 s, et 6 % de départs ratés (avant : de 0,1 à 0,5 s, et jusqu'à 0,06 s pour les
  « bons départs »).

**Banc** (`depart.js`, joueur en pole, Grand Prix et GT), écart avec la meilleure IA à 2 s :

| Cas | Avant | Après |
|---|---|---|
| Accélérateur gardé pendant les feux | +14 m | −2,4 à −3,6 m |
| Réaction de 0,25 s, ou frein + gaz | — | −1 à −1,9 m, à peu près comme une IA moyenne |
| Départ anticipé | non vu en GT | faux départ et pénalité |

Les bancs existants passent : `races.js` (40 courses, 0 erreur), `nav.js`, `qualifs.js`, `ui.js --lang=en`.

### Lot A1 · Rythme des IA (§ 2.1)

**Causes trouvées en plus de celles du § 2.1** :
- **Courbure de la ligne de course fausse** (`js/10b-ligne.js`). Elle était calculée sur la normale de l'axe, avec un pas fixe : côté corde,
  elle sous-estimait les virages jusqu'à 27 % (GT Collines : 88 m de rayon vu pour 64 m réels). L'IA arrivait trop vite et corrigeait en
  freinant dans le virage. Le tour « optimal » de référence était trop rapide lui aussi, donc inatteignable. La courbe de « 1 082 m » du
  § 2.1 fait en réalité 314 m.
- **Ligne de course tirée vers la corde** : l'optimiseur réduisait les coudes sans tenir compte de l'écart entre les points. Il réduit
  maintenant la courbure au carré le long de la ligne.
- **Vitesse de corde imposée 20 m trop tôt** : la courbure était lissée sur 20 m devant la voiture. La fenêtre est ramenée à 10 m.
- **Charge latérale mal estimée** : l'IA la calculait avec la courbure lissée, se croyait presque en ligne droite et ne freinait qu'à 30 %.
  Elle mesure maintenant la charge réelle (lacet × vitesse).

**Ce qui a changé** (`js/10-ai.js`, sauf mention) :
- **Marge de virage** sur la ligne : 1,03 au niveau 100, 1,005 en Normal, 0,96 pour un débutant en Facile (avant : 0,94 au plus).
  La vitesse de virage du moteur physique est un peu prudente : à 1,03, l'IA ne sort jamais des limites.
- **Freinage prévu** : 73 à 93 % du freinage de la voiture selon le niveau (avant : 53 à 83 %).
  - En virage, il est réduit par l'ellipse d'adhérence : freiner en tournant consomme de l'adhérence.
  - La distance de freinage tient compte de l'appui aérodynamique, qui baisse avec la vitesse.
- **Régulateur** : le freinage est dosé selon l'adhérence qui reste ; un petit excès de vitesse ne demande qu'un frein léger.
- **Direction anticipée** : l'IA braque selon la courbure qui arrive au lieu de corriger après coup. Seulement sur la ligne, à au moins
  60 % de ligne, sans voiture à côté, et pas en karting.
- **Sortie de virage** : quand il reste de la place vers l'extérieur, l'IA garde assez de gaz pour tenir sa vitesse au lieu de lever le pied.
- **Part de ligne de course selon la difficulté** (`js/01-config.js`) : Facile 0,6 (avant 0,45), Normal 0,85 (0,7), Difficile 0,95 (0,9).
- **Commissaire** (`js/15zzz-arbitre.js`) : seuil de vitesse en virage relevé de 1,08 à 1,25. La courbure étant maintenant exacte, une IA
  honnête atteint 1,07 au plus, et une adhérence doublée reste disqualifiée (Grand Prix Mont, GT Collines).
- **Essayé puis écarté** :
  - une ligne plus large (bord à 0,8 ou 1,4 m au lieu de 1,8) doublait les contacts et le hors-piste en course ;
  - la direction anticipée en karting le rendait plus lent.

**Banc seul en piste** (`ia-trace.js`). Pourcentages comparés au tour optimal recalculé sur la courbure exacte :

| Circuit | Avant, niveau 100 | Après, niveau 100 | Après, niveau 50 |
|---|---|---|---|
| Grand Prix · Collines | 37,76 s | 37,61 s (+0,1 %) | 38,97 s (+3,6 %) |
| Grand Prix · Vallon | 33,94 s | 33,39 s (0,0 %) | 34,32 s (+2,8 %) |
| Grand Prix · Ville de nuit | — | 28,82 s (+0,9 %) | — |
| GT · Collines | 45,99 s | 45,73 s (+1,1 %) | 46,98 s (+3,8 %) |
| Hyper · Ring | 83,87 s, 95 m sur le vibreur | 83,06 s (−0,1 %) | 86,56 s (+4,2 %) |
| Karting · kart2 | 38,09 s | 38,22 s (+3,7 %) | 38,57 s (+4,6 %) |
| Karting · kart1 | 25,21 s | 25,24 s (+2,5 %) | 25,51 s (+3,6 %) |
| Stock-car · ovale | 31,84 s | 31,80 s (−0,3 %) | 31,92 s (0,0 %) |
| Monoplaces · ovale | 25,88 s | 25,88 s (+5,3 %) | 25,94 s (+5,5 %) |

- Hors des limites de piste : 0 m partout.
- Objectif du § 2.1 tenu sur routier : niveau 100 à moins de 1,5 % (0 à 1,1 %), niveau 50 vers 4 % (2,8 à 4,2 %).
- **Pas tenu** :
  - en karting (2,5 à 3,7 %) ;
  - sur l'ovale des monoplaces (+5,3 %) : c'est le frottement des pneus à forte charge latérale, que le tour optimal ignore. La ligne
    des ovales n'a pas changé.
- **Freinages là où l'optimal ne freine pas** : il en reste 1 à 4 par tour, de 15 à 25 m, qui retirent 15 à 25 km/h dans des courbes de
  200 à 480 m. Avant : 5 par tour, de 20 à 30 m, commencés trop tôt, jusqu'à −38 km/h.

**Courses** (`ai-bench.js`, 150 s, 20 voitures, 6 graines). Moyenne sur Grand Prix Collines, GT Collines, karting kart2, stock-car ovale et
Grand Prix Vallon :

| | Avant | Après |
|---|---|---|
| Contacts (dont durs) | 5,3 (0,8) | 4,6 (0,7) |
| Murs | 8,7 | 4,7 |
| Hors piste | 2 s | 4 s |
| Trains (voitures-secondes) | 2 402 | 2 308 |
| Talent / place (ρ) | 0,69 | 0,74 |

- Meilleur tour en course : Grand Prix Collines 40,56 → 39,63 s, GT Collines 49,53 → 47,90 s, Grand Prix Vallon 35,63 → 34,83 s,
  karting 39,05 → 39,03 s.
- **À surveiller : Grand Prix Vallon**. Sur 8 graines, les contacts passent de 7,9 à 8,8 (durs : 1,0 → 1,6) et le hors-piste de 6 à 10 s.
  Quatre variantes ont été essayées : sans le gaz de sortie de virage, avec une garde derrière une voiture, en exigeant plus de place, et
  avec une marge de 0,99. Les chiffres partent dans tous les sens (de 2,5 à 13,8 contacts selon la variante), sans tendance : c'est le
  hasard des courses en peloton, pas un réglage.
- Les trains baissent peu. Le reste viendra des voitures aux points forts différents (A2).

**Trouvé en plus, pour le lot E** : `anti-triche.js` ne détecte pas une vitesse de pointe +30 % en karting (kart5). C'était déjà le cas
avant ce lot.

Les bancs existants passent : `races.js` (80 courses, 0 erreur), `determinism.js` (10 courses sur 10 identiques), `qualifs.js`, `nav.js`,
`depart.js`.

### Lot A2 · Une voiture par écurie, avec ses qualités et son défaut (§ 2.3)

**Avant** : en course rapide, les 20 voitures étaient identiques. En carrière, une note par écurie faisait varier les quatre valeurs
ensemble, si bien que la voiture la plus rapide l'était sur tous les circuits.

**Ce qui a changé** (`js/13j-concepts.js`, nouveau) :
- **Quatre axes** :
  - ligne droite : vitesse de pointe ;
  - virages rapides : appui aérodynamique, avec l'adhérence de base compensée pour que les virages lents n'y gagnent rien ;
  - virages lents : adhérence mécanique et un peu de freinage, avec moins d'appui pour que les virages rapides n'y gagnent rien ;
  - sorties de virage : accélération.
  Dans les catégories qui n'ont presque pas d'appui (moins de 0,1 : karting, stock-cars, camions, terre…), l'axe « virages rapides »
  devient « freinage ».
- **Sept concepts pour sept écuries**, chacun avec deux qualités (+1 cran) et un défaut (−1 cran) : Moteur, Faible traînée, Gros
  appui, Agile, Mécanique, Motricité, Châssis. Chaque axe est une qualité 3 ou 4 fois et un défaut 1 ou 2 fois.
- **Un cran vaut environ 0,5 % du tour optimal**, quel que soit l'axe et la catégorie. Les facteurs sont mesurés par le banc
  (`concepts.js --calib`) sur tous les circuits de chaque catégorie. En Grand Prix, la vitesse de pointe va de 339 à 349 km/h selon
  la voiture.
- **Voiture standard**, celle du joueur en course rapide : équilibrée, de +0,16 à +0,24 cran sur chaque axe selon la catégorie, pour valoir la moyenne
  des concepts. En carrière, ta voiture est celle de ton écurie.
- **Écurie → concept** :
  - en course rapide, toujours le même (Volta Motorsport : ligne droite et virages rapides, faible dans les virages lents) ;
  - en carrière, mélangé par la graine de la carrière, sans tirage de plus : les mêmes courses pour la même graine.
- **Option « Voitures : différentes / identiques »** en course rapide (options avancées), avec la liste des voitures des écuries. Les
  modes spéciaux (défis, contre-la-montre, à deux) gardent des voitures identiques. Sans concept : démolition, drift, tondeuses,
  monster trucks.
- **Affiché** :
  - sur la fiche « Écurie » de la carrière (ton écurie, toutes les écuries, chaque offre de contrat) ;
  - sur la carte du contrat au QG et sur la fiche d'un pilote ;
  - qualités en vert, défaut en rouge.
- **Essayé puis écarté** : +0,7 et −1,4 cran, pour que la voiture standard soit la voiture de base. Un défaut aussi fort coûtait plus
  que deux qualités ne rapportaient sur les ovales, où un axe compte presque seul (Monoplaces : jusqu'à +0,55 % en moyenne).

**Banc** (`tools/audit/concepts.js`, tour optimal de chaque circuit, comparé à la voiture standard) :
- **Équilibre** : sur les circuits de sa catégorie, chaque concept est à ±0,1 % de la voiture standard, et à ±0,2 % au plus
  (Legends, 5 circuits ; Monoplaces : +0,15 %). Seuil : ±0,25 %.
- **Écart entre le meilleur et le moins bon concept sur un même circuit** (médiane) : de 0,36 % (Midgets) à 2,1 % (Super-modifieds),
  0,98 % en Grand Prix.
  - Au Cyprès, rapide : Faible traînée −1,37 %, Mécanique +0,94 %.
  - Aux Dunes : tout à ±0,15 %.
- **Le plus rapide change selon le circuit** : 5 ou 6 concepts différents en tête en Grand Prix, GT, endurance, stock-car et camions.
- **Tour de l'IA** (niveau 100, seule en piste) avec chaque voiture : l'ordre réel suit la prévision (ρ = 0,89 au Cyprès, 1,00 en GT
  sur le Roval, 0,86 en karting), sans sortie des limites. L'IA tire donc parti de sa voiture.

**Courses** (`ai-bench.js`, mêmes 6 graines et 5 courses qu'en A1) :

| | A1 | A2 |
|---|---|---|
| Contacts (dont durs) | 4,6 (0,7) | 4,3 (0,5) |
| Murs | 4,7 | 5,1 |
| Hors piste | 4 s | 4 s |
| Trains (voitures-secondes) | 2 308 | 2 224 |
| Talent / place (ρ) | 0,74 | 0,76 |

Les bancs existants passent : `races.js` (80 courses, 0 erreur), `determinism.js` (10 sur 10), `anti-triche.js` section A (aucune
voiture honnête sanctionnée), `real-bench.js` (mode Réaliste : 0 écart de plus de 5 %), `qualifs.js`, `nav.js`, `ui.js --lang=en`
(276 clics, 0 erreur, aucun nouveau texte sans traduction), `save-migration.js`, `sauvegarde.js`, `ecurie.js`, `pilote.js`.
`save-migration.js` échouait depuis le lot 0 : les feux réalistes posés une fois pour toutes les sauvegardes y passaient pour une perte.
Ce changement voulu, comme la nouvelle option, fait maintenant partie des exceptions du banc.

---

### Lot A3 · Deux pilotes par écurie (§ 2.9)

**Avant** : en carrière, 7 écuries de 3 pilotes, attribués par numéro ; en course, chaque voiture avait sa propre livrée et rien ne
reliait deux coéquipiers. Pas de classement des constructeurs. En course rapide, pas d'écurie du tout.

**Ce qui a changé** :
- **11 écuries de deux pilotes** (`js/13b-meta.js`) : les 7 d'avant, à la même place (les sauvegardes s'y réfèrent par numéro), et 4
  nouvelles, inventées : Lynx Motorsport, Aurore Racing, Cobalt Works, Atlas Racing. Les baquets vont deux par deux (ids 1-2 → la
  première écurie, 3-4 → la deuxième…).
  - En carrière, tu prends le 2e baquet de ton écurie ; son titulaire court pour Atlas Racing, la seule écurie qui n'aurait sinon
    qu'un pilote. Un changement d'écurie (offre acceptée) t'envoie un message : ton coéquipier, et le pilote qui te cède sa place.
  - Au-delà de 22 voitures (course rapide, super-ovale), 4 écuries invitées (Corvid, Ibis, Fonderie, Grenat), hors championnat.
  - En course rapide, les écuries sont là aussi (deux voitures chacune) ; toi, tu cours pour ton compte. Les modes spéciaux (défis,
    contre-la-montre, à deux) restent sans écurie.
- **Même livrée pour les deux voitures** : la couleur de l'écurie et un accent (`c2`), le même logo ; numéro et casque différents. La
  voiture (concept du lot A2) est celle de l'écurie.
- **Classement des constructeurs** : points des deux pilotes (toi compris). Onglet « Constructeurs » au QG (avec les deux noms),
  podium des constructeurs sur l'écran de fin de saison, ta place sur l'écran des résultats. En fin de saison, un message annonce
  l'écurie championne ; sa voiture progresse pendant l'intersaison (+0,03 de force, contre +0,015 pour l'écurie du champion pilote :
  avant, seul le titre pilote comptait, +0,03).
- **Duel avec ton coéquipier** :
  - sur l'écran des résultats, « Duel avec … » (places des deux) et le duel de la saison (courses et qualifs) ;
  - à la radio, quand il te passe ou que tu le passes (au plus une fois toutes les 25 s) ;
  - les coéquipiers IA se collent pour l'aspiration (avant, la règle comparait des numéros d'écurie calculés à l'ancienne) ; les
    consignes d'équipe suivent la nouvelle écurie.
- **Ton premier coéquipier est un pilote confirmé**, 8e du plateau sur 20 (le rival à part). Tiré au hasard, il pouvait être le plus
  lent du plateau : dans la carrière « faible » du banc du récit, tu le battais à chaque course et le jalon « coéquipier » ne se jouait
  jamais. Avec un coéquipier médian, essayé d'abord, le duel restait trop serré pour se déclencher.
- **Plateaux réduits** (remplacé le 26 décembre 2026 par des places gagnées en qualifications, voir CONCEPTION.md) (petits ovales, catégories à 16 ou 18 voitures) : on garde des écuries entières. Toi, ton coéquipier et
  l'écurie de ton rival courent toujours ; les autres écuries tournent, par une fenêtre qui avance d'une manche à l'autre. Sur une
  saison de 22 manches à 16 voitures, chaque écurie saute 7 ou 8 manches. La première version, un simple décalage, faisait sauter de
  6 à 10 manches selon l'écurie.
- **Fait au passage** : la taille du plateau (`Rules.fieldSize`) et les engagés (`Rules.entries`) sont calculés en un seul endroit.
  Les deux surcouches qui la modifiaient (`15p-cats2.js`, `15zq-histoire.js`) sont supprimées.
- **Sauvegardes** : la force des écuries passe de 7 à 11 valeurs (les nouvelles partent de leur force de base), la reconnaissance des
  écuries aussi ; le bilan de saison garde le classement des constructeurs. `save-migration.js` en tient compte.
- **Écrans** : fiche « Écurie » avec le duo et la voiture, ligne « Coéquipier », couleur de l'écurie sur la tour de classement, au
  garage, à l'accueil et au bureau ; ligne « Écuries » en course rapide (options avancées). Tous les textes ont leur traduction
  anglaise (Aurora Racing, Foundry Racing, Garnet Racing).

**Trouvé en route** :
- **Drapeau bleu annoncé à tort** (banc de la radio) : « laisse passer Lindqvist » alors qu'il venait d'être doublé. La voiture qui
  arrive n'est recalculée que tous les quarts de seconde ; l'annonce vérifie maintenant, au moment de s'afficher, qu'elle est encore
  derrière toi.
- **« C'est libre » avec une voiture à côté** (banc de la radio) : voiture du joueur en travers, une voiture juste derrière dans l'axe
  de la piste était à 2 m sur le côté de la voiture. Le spotter vérifie aussi dans le repère de ta voiture avant de dire « dégagé ».
- **Reprise de piste dangereuse** (banc des courses : une course Hypercars à Vallon jamais finie, deux voitures détruites). Une IA
  accidentée (78 % de dégâts) revenait en travers de la piste à 18 km/h sous le nez d'une voiture à 220 km/h. Changements dans
  `js/10-ai.js` :
  - après un incident (herbe, gravier, remise en piste, voiture presque arrêtée hors de sa trajectoire), tant qu'elle roule sous la
    moitié de sa vitesse maximale, l'IA longe le bord de la piste et y reprend de la vitesse ; elle ne rejoint sa trajectoire qu'une
    fois relancée ;
  - si une voiture lancée arrive dans les 2,5 s, elle ne bouge plus en travers et freine si elle roule vers le milieu (10 s d'attente
    au plus) ;
  - une voiture bien plus lente qui traverse est vue avant d'être dans le couloir (sa place en travers quand on l'atteindra, sur au
    plus 1,2 s) ;
  - une voiture arrêtée ou très lente est vue de plus loin (2,5 s) et on lui laisse 0,5 m de plus que le couloir, si la piste le permet
    (en karting, la marge de plus bouchait le passage).
  Deux premières versions ont été écartées grâce au banc de l'IA : attendre sur place dans l'herbe tant qu'une voiture arrive dans
  les 5 s (avec le peloton qui passe toutes les 2 s, une voiture y restait jusqu'à la fin ; Grand Prix Vallon : 42 s hors piste par
  course au lieu de 9), et se déclencher pour toute voiture lente au bord de la piste (dans une épingle, une voiture qui passait
  normalement freinait).
- **Direction de l'IA à basse vitesse** : sous 30 à 40 km/h, c'est l'angle de braquage qui limite la rotation, pas l'adhérence. L'IA
  ne braquait qu'une fraction de ce qu'il fallait (épave à 15 km/h, cap à 40° vers la piste : 7 % de braquage, elle traversait toute
  la piste au lieu de longer le bord). Après un incident, elle vise aussi plus près (7 m au lieu de 16).
- Nouveau banc `tools/audit/reprise.js` : une épave au bord ou dans le gravier, une voiture lancée qui arrive, sur 5 circuits de
  5 catégories (28 cas). Avant le lot : 0 sur 28 et 4 chocs. Après : 28 sur 28, aucun choc.

**Banc** (`tools/audit/ecuries.js`, tout passe) :
- A. Quelle que soit ton écurie (les 11 essayées) : deux pilotes par écurie, ton coéquipier avec toi, le titulaire de ton baquet chez
  Atlas.
- B. Course de carrière : 22 voitures, 11 écuries ; livrée, logo et voiture communs aux deux pilotes, numéros différents ; ta voiture
  aux couleurs de ton écurie.
- C. Plateaux de 16, 18 et 20 : écuries entières, la tienne et celle du rival toujours là ; sur 22 manches à 16 voitures, 7 ou 8
  manches sautées par écurie (écart de 1).
- D. Course rapide à 9, 22 et 30 voitures : écuries par deux, dans l'ordre, invitées au-delà de 22, toi sans écurie.
- E. Constructeurs : points des écuries = somme des points des pilotes (329 = 329), titre annoncé par message.
- F. Sauvegarde d'une carrière à 7 écuries : forces et reconnaissance gardées, les 4 nouvelles ajoutées.
- G. 3 saisons simulées : mercato sans pilote en double, duel avec le coéquipier compté, message « Ton coéquipier » au changement
  d'écurie.
- H. Onglet Constructeurs et fiche Écurie, en français et en anglais, sans texte resté en français.

**Courses** (`ai-bench.js`, mêmes 6 graines et 5 courses qu'en A1) :

| | A2 | A3 |
|---|---|---|
| Contacts (dont durs) | 4,3 (0,5) | 4,2 (0,4) |
| Murs | 5,1 | 4,0 |
| Hors piste | 4 s | 3 s |
| Trains (voitures-secondes) | 2 224 | 2 284 |
| Talent / place (ρ) | 0,76 | 0,75 |

Les bancs existants passent : `races.js` (80 courses, 0 erreur, 0 course inachevée), `determinism.js` (10 sur 10), `radio.js`,
`recit.js`, `qualifs.js`, `nav.js`, `real-bench.js`, `pilote.js`, `standings.js`, `ecurie.js`, `story.js`, `save-migration.js`,
`sauvegarde.js`, `ui.js --lang=en`. `anti-triche.js` garde deux échecs, tous deux déjà là avant le lot et laissés au lot E : la pointe
+30 % en karting, et le « ralenti fait main » au contre-la-montre (temps de jeu / temps réel 0,82 ; 0,86 sur le code du lot A2).

**Limite** : passer une épave arrêtée au bord de la piste ralentit encore la voiture lancée vers 100 km/h (elle laisse la place
d'un couloir de plus). À revoir avec les drapeaux jaunes locaux (lot E).

### Lot A4 · IA en qualifications et écarts réalistes (§ 2.2)

**Avant** :
- Pendant ta séance, la piste était vide. Les temps des IA sortaient d'une formule, `référence × (1 + 0,045 × (1 − talent)) / rythme` :
  4,1 à 4,5 % de la pole au dernier, sans que la voiture compte. Le niveau de difficulté y était compté deux fois (déjà dans la
  référence, puis en divisant par le rythme).
- En carrière, au tour seul en piste, de 8,5 à 11 % séparaient l'IA la plus rapide de la plus lente (Grand Prix : 10,6 %). Le talent
  changeait aussi la voiture (vitesse de pointe, adhérence, accélération, freins), et la force de l'écurie presque pas. En F1 : 1,5 à 2 %.

**Ce qui a changé** :
- **Les IA roulent pendant ta séance** (`js/15zzy-qualifs.js`), dans les formats à tours libres (Q1 · Q2 · Q3, Fast 12, Hyperpole) :
  - chaque IA sort une fois par partie, à un moment tiré au sort : la plupart dans la première moitié, 15 % dans le dernier tiers ;
  - elle entre en piste au début de ton tour de sortie, là où il y a de la place : jamais sous tes yeux, ni sur une autre voiture
    (les distances suivent la longueur du tour, pour le karting) ;
  - tour de sortie au ralenti (92 %), puis un ou deux tours lancés, puis un tour de rentrée ; dans les tours lents, elle s'écarte et
    ralentit quand une voiture lancée arrive dans les 160 m, toi compris ;
  - ses tours lancés sont chronométrés comme les tiens (secteurs, limites de piste) et tombent en direct sur le classement ; le
    drapeau à damier arrête ceux qui commencent trop tard ;
  - après un tour gâché (plus de 2,5 % du meilleur temps de la séance, ou aucun temps), elle ressort une fois s'il reste le temps d'un
    tour de sortie et d'un tour lancé ;
  - une voiture accidentée ou arrêtée rentre (« voiture hors d'usage »), sans compter pour la course ;
  - à la fin de la partie, les tours qui n'ont pas pu se faire en piste (place jamais libre, voiture accidentée, PASSER) reçoivent un
    temps du modèle ci-dessous : personne ne reste sans temps ;
  - après la séance, chaque IA retrouve son carburant, ses pneus, son énergie et sa place sur la grille ;
  - la séance a son propre tirage au sort : la course reste la même, quelle que soit la durée de tes qualifications.
- **Le modèle de temps** (`Qualy.solo`, `js/15c-rules.js`) : le tour seul en piste de chaque IA, avec son pilote et sa voiture,
  simulé une fois (environ 50 ms, demi-réservoir, pneus neufs, sans erreur) puis gardé en mémoire. Il sert aux formats d'un tour
  (ovales, terre), aux parties simulées quand tu es éliminé, aux tours inachevés, et aux séances simulées du week-end
  (`js/15zze-weekend.js` ; avant : la même formule à 4,5 %). Temps de qualification = ce tour, ± 0,4 %, une faute de temps en temps.
- **Toi, en séance ou course simulée** : ta place dans ce plateau d'après ta forme (tes dernières places, où ta voiture compte déjà).
  Forme 1 (tu gagnes) : près du meilleur temps des IA ; forme 0 : vers l'arrière. Sans course jouée, tu tends vers le 7e ou 8e temps.
- **La voiture tient de l'écurie, le tour du pilote** (`js/10-ai.js`, `js/13b-meta.js`) :
  - en carrière, le talent d'une IA ne change plus sa voiture qu'à 15 % de l'effet d'avant ;
  - la force de l'écurie vaut la même chose pour toi et pour les IA (`Meta.TBK` : 1,3 m/s de pointe et 0,4 d'adhérence par point).
    Avant : 1,6 et 0,5 pour toi, et pour les IA 1,6 et 0,5, plus une voiture meilleure avec le talent ;
  - la voiture d'un pilote moyen part de ta voiture de base, avant tes achats au garage (avant : 0,4 d'adhérence et 1 de freinage de
    plus). En début de carrière, toutes les IA avaient une meilleure voiture que la tienne ; maintenant ton coéquipier a la même ;
  - au volant, **sur la trajectoire** (tour lancé, qualifications), le rythme garde l'ordre des talents mais se resserre vers le haut :
    le talent 1 garde son tour (calé par le lot A1 à moins de 1,5 % du tour optimal), les pilotes moyens et les débutants se
    rapprochent. Effet du talent, de 0,05 à 0,9, au tour seul en piste : de 5,4 à 0,8 % en Grand Prix, de 2,9 à 0,4 % en karting, de
    4,2 à 0,6 % en stock-car ;
  - **hors trajectoire** (dépassement, trafic, couloir), le talent entier compte, comme avant : c'est roue contre roue que les pilotes
    se distinguent. Les erreurs, l'agressivité, les dépassements et la régularité suivent aussi le talent entier ;
  - à moins de 3 m du bord extérieur d'un virage, l'IA garde jusqu'à 3 % de marge de vitesse : il ne lui reste pas de place pour
    s'arrondir.
  - **À savoir** : en tour lancé, le milieu du plateau roule plus vite qu'avant. Le niveau de difficulté reste le réglage de tous.

**Trouvé en route** :
- **La voiture n°1 courait avec le pilote du tour de référence** : le calcul de la référence des qualifications remplaçait son pilote
  par un talent 1 et ne le lui rendait pas. Elle garde maintenant le sien (dans le banc : talent 0,19).
- **En course rapide, le talent affiché ne disait presque rien du rythme** : la grille est triée par talent après la création des IA,
  mais chaque voiture gardait la trajectoire de son talent de départ (corrélation entre le talent et le tour seul en piste : 0,23).
  La trajectoire est recalculée dès que le talent change (course rapide, modes histoire, pilotage automatique…).
- **Une IA restait hors trajectoire jusqu'à 12 s derrière une voiture déjà loin** : le mode dépassement ne s'arrêtait que si la cible
  repassait derrière. Il s'arrête maintenant quand elle s'échappe (plus de 50 m) ou quitte la piste. En qualifications, des tours
  lancés coûtaient ainsi jusqu'à 10 % ; en course aussi, ça jouait.
- Le banc `qualifs.js` comptait mal les pauses quand le joueur est éliminé avant la dernière partie (ce qui arrive maintenant en
  Fast 12, avec des IA plus serrées).
- Le banc du récit (`recit.js`) ne voyait la scène de l'aide de Téo au National qu'au hasard des réponses tirées au sort (accepter
  le pacte du Régional). Avec des places de carrière plus réalistes, le tirage a changé et la scène ne se jouait plus. Une des
  carrières du banc répond maintenant « Je réfléchis », puis accepte sur la grille et tient le pacte : la scène ne dépend plus du hasard.
- **Essayé puis écarté**, grâce aux bancs :
  - le talent resserré partout, aussi hors trajectoire : banc des courses à 6,1 contacts (1,0 durs) et 10,6 chocs contre le mur par
    course, au lieu de 4,2 et 4,0 en A3 (sur ovale, 16 chocs contre le mur, en dépassant par l'extérieur). Ni un resserrement moitié
    moindre (5,4 contacts), ni une IA qui renonce à un dépassement où elle ne gagne rien en 2 s (5,6) ne suffisaient ;
  - ton tour simulé mené par l'IA dans ta voiture, à ta forme : le talent ne faisant plus que 0,4 à 0,8 % d'écart, ta forme ne comptait
    presque plus. Dans une carrière de GT simulée (banc du récit), un pilote en pleine forme finissait dernier, comme un pilote en
    méforme, et les jalons « première victoire », « podium » et « titre » ne se jouaient plus.

**Banc** (`tools/audit/ecarts.js`, tout passe) :

A. Tour seul en piste, de la pole au dernier (21 IA) :

| Série (circuit du banc) | Course rapide | Carrière, 1re saison |
|---|---|---|
| Grand Prix (routier court) | 1,75 % | 2,73 % |
| GT (routier ; carrière : forêt) | 0,50 % (19 IA) | 1,99 % |
| Karting | 1,29 % | 1,54 % |
| Monoplaces d'ovale (ovale moyen ; carrière : routier court) | 2,31 % | 2,88 % |
| Stock-car (ovale moyen ; carrière : trombone) | 1,87 % | 3,34 % |

  Seuils : 2,2 % en course rapide de Grand Prix (même voiture pour tous), 3 % en carrière de Grand Prix, 3,5 % ailleurs.

B. Deux coéquipiers : même voiture, au plus 0,51 % d'écart entre deux coéquipiers (la part du pilote), contre 2,65 % entre
  écuries ; le meilleur pilote devant dans 7 duels sur 7 ; le talent 1 dans la voiture de référence : 28,20 s pour 28,21 s.

C. Séance de Grand Prix (Q1 · Q2 · Q3) au pilote automatique : aucune erreur, aucun choc avec toi ; 42 sorties sur 42 faites en piste, jusqu'à
  19 IA en piste en même temps ; 20 voitures classées sur 20 ; de la pole au 18e : 1,90 %, au dernier : 3,62 % ; tours en piste à
  0,21 % de leur tour seul (médiane) ; carburant, pneus et places rendus ; aucun tirage du hasard de la course pendant la séance.

D. Séances simulées : la voiture n°1 garde son pilote (talent 0,19) ; 22 temps, de la pole au dernier 2,60 % ; pole
  simulée 27,70 s pour un meilleur tour seul de 27,73 s.

**Courses** (`ai-bench.js`, mêmes 6 graines et 5 courses qu'en A1) :

| Moyennes par course | A3 | A4 |
|---|---|---|
| Contacts (≥ 10 m/s), dont durs | 4,2 (0,4) | 2,6 (0,5) |
| Chocs contre le mur | 4,0 | 5,2 |
| Hors piste (s) | 3 | 2 |
| Dépassements | 129 | 117 |
| Trains (voitures × s) | 2284 | 2273 |
| Talent / place (ρ) | 0,75 | 0,73 |
| Meilleur tour, Grand Prix routier | 39,56 s | 38,91 s |

  Par course, contacts : Grand Prix routier 6,7 → 0,8, Vallon 8,2 → 5,2, GT 0,8 → 1,0, karting 1,2 → 1,8, stock-car 4,3 → 4,0.
  Chocs contre le mur : 1,3 → 0, 2,0 → 2,2, 0 → 1,7, 13,8 → 17,7, 2,7 → 4,3. Tours seuls de l'IA (`ia-trace.js`) : inchangés
  (Grand Prix routier 37,53 s, Vallon 33,35 s, ville 28,76 s, GT 45,54 s).

Les bancs existants passent : `races.js` (80 courses, 0 erreur, 0 course inachevée), `determinism.js`, `reprise.js` (28 scénarios,
0 choc), `qualifs.js`, `recit.js`, `story.js`, `ecuries.js`, `radio.js`, `nav.js`, `pilote.js`, `standings.js`, `ecurie.js`,
`save-migration.js`, `sauvegarde.js`, `real-bench.js`, `ui.js --lang=en`. `anti-triche.js` garde deux échecs, mais plus les mêmes :
la pointe +30 % en karting est maintenant vue (32 s après) ; l'accélération ×2,5 en GT ne l'est plus (1,43 fois la meilleure
accélération possible, au-dessus du seuil de 1,3, mais pas les trois fois en 30 s qu'il faut : le banc
dépend de la course de la voiture qui triche, celle en tête à 10 s) ; le « ralenti fait main » reste neutralisé sans être sanctionné. Les deux sont pour le lot E.

**Limites** :
- En karting (825 m, jusqu'à 13 karts dans la partie), la place manque : 8 sorties sur 21 ne trouvent pas de trou en Q1, 5 sur 15 en
  Q2. Ces karts reçoivent leur temps du modèle à la fin de la partie.
- Un tour lancé peut tomber dans le trafic ou sur une faute sans qu'il reste le temps de ressortir : le dernier d'une partie peut
  finir à 3 ou 4 % de la pole, parfois plus (une fois 6,8 % sur un tour gâché, en fin de Q1).
- Formats d'un tour (ovales, terre) : les IA ne roulent pas, leurs tours tombent au fil de la manche depuis le modèle.
- Karting : les petits frottements contre les pneus des épingles restent un peu plus nombreux qu'en A3 (17,7 par course contre 13,8, à 3 à 6 m/s, en suivant le bord dans l'épingle).

### Lot B · Pneus et glisse (§ 2.4, § 2.5)

**Avant** (mesures du § 2.4 et du § 2.5) :
- Tendres neuves 0,39 s plus rapides que les moyennes en Arcade (1 %), 0,21 s en Simulation (0,55 %). Usure linéaire sans falaise : au
  5e tour, les tendres (39,68 s) étaient déjà plus lentes que les dures (39,14 s). En Simulation, les trois gommes chauffaient à
  106-110 °C, loin de la plage des tendres (88 °C).
- Au plein braquage, une monoplace dérivait de 17 à 19° à 79 km/h, et de plus de 6° en 1,2 s. La rotation visée était plafonnée à
  1,1 × l'adhérence, sans aide de stabilité.

**Ce qui a changé, côté pneus** :
- **Gommes plus écartées** (`js/04b-phys.js`, `COMP`) :
  - adhérence : tendres 1,04 → 1,06, dures 0,97 → 0,96 ;
  - usure : tendres 1,4 → 1,6, dures 0,72 → 0,70 ;
  - durées visées : 1 : 1,6 : 2,3.
- **La falaise** (`tireWearGrip`, réglages dans `CFG.tire`) :
  - la gomme ne perd que 6 % par 100 % d'usure jusqu'à 70 % (−4 %), puis 16 % de plus entre 70 et 100 % ;
  - à 100 %, l'adhérence est la même qu'avant (0,78) ;
  - avant : `1 − 0,22 × usure^1,2`, une pente régulière (−11 % à mi-usure).
  - Le freinage suit la même courbe.
- **Une chauffe propre à chaque gomme** :
  - masse thermique (`tm`) : les tendres sont chaudes en un tour, les dures en deux ou trois ;
  - chaleur produite (`hk`) ;
  - largeur de la plage, côté froid et côté chaud (`cw` / `hw`) : tendres 24 / 18 °C, moyennes 28 / 24, dures 32 / 32 ; avant,
    28 °C des deux côtés pour toutes. Les tendres sortent donc vite de leur plage quand on les fait glisser.
  - Température idéale : 101 °C pour les trois gommes sèches (avant 88 / 95 / 102). La chauffe en virage passe de 6 à 5 : c'est elle
    qui menait tout le monde à 106-110 °C.
- **Mode Réaliste** (`js/15zr-physique2.js`) : il ajoutait sa propre falaise (−22 %) par-dessus l'usure normale, soit 0,61 d'adhérence
  à 100 %. La falaise vaut maintenant pour tous les modes : 0,78 à 100 %, partout. Réaliste garde une plage plus étroite (côté froid
  × 0,7, côté chaud × 1,05 de celle de la gomme), au lieu de 20 / 30 °C pour toutes.
- **Stratégie** (`js/15zj-strategie.js`) : l'usure maximale d'un train passe de 0,86 à 0,78. Les IA et les plans d'arrêt s'arrêtent
  avant la falaise.
- **L'effet se voit et s'entend** :
  - sur la tour de classement, une barre sous la lettre de la gomme montre ce qui reste ; elle passe au rouge après la falaise ;
  - l'ingénieur prévient un ou deux tours avant (« Pneus à 64 % : la falaise arrive dans 1 tour(s), ensuite ils lâchent. »), puis
    une fois la falaise passée (« Rentre dès que possible. »), sauf dans le dernier tour ;
  - la question « Et les pneus ? » parle de la falaise. Les phrases sont aussi en anglais.

**Ce qui a changé, côté glisse** :
- **Une fenêtre de stabilité par catégorie** (`js/05c-bodies.js`, `STAB_OF` ; appliquée dans `stepCar`) :
  - au-delà d'un angle de dérive, le plafond de rotation descend de 1,1 × l'adhérence à 0,95-0,98 × ;
  - le braquage en trop élargit alors la trajectoire (sous-virage) au lieu de faire partir l'arrière ;
  - seule la rotation qui creuse la dérive est freinée : contre-braquer reste libre.

  Fenêtres par catégorie (début, plein effet, plafond) :

  | Catégorie | Début | Plein effet | Plafond |
  |---|---|---|---|
  | Monoplaces (Grand Prix, Formule régionale, Indy, électrique), hypercars | 1,5° | 4° | 0,95 |
  | Prototypes | 1,8° | 4,5° | 0,95 |
  | GT | 2° | 5° | 0,96 |
  | Stock-cars, camions | 2,5° | 6° | 0,97 |
  | Late models, modifieds | 3° | 7° | 0,97 |
  | Legends, anciennes | 3,5° | 8° | 0,98 |

  Pas de fenêtre pour le drift, la terre, le rallycross, les sprint cars, les midgets, le derby, les tondeuses, les monster trucks,
  ni sur toute piste de terre : on y glisse exprès. Le karting reste libre.
- **Aide de stabilité**, nouveau réglage de Assistances (« Sans · Moyenne · Complète », Moyenne par défaut, aussi pour les sauvegardes
  existantes) :
  - une fenêtre plus serrée pour toi : Moyenne de 1,2 à 3,5°, plafond 0,95 ; Complète de 0,8 à 2,5°, plafond 0,93 ;
  - au-delà de la fenêtre, les gaz sont réduits, de 45 % au plus (Moyenne) ou de 80 % (Complète) ;
  - sans effet en drift, sur terre et en rallycross.
- Pas d'antipatinage à part : le modèle ne fait pas patiner les roues arrière à l'accélération. Dans une glisse, c'est la coupure des gaz
  de l'aide de stabilité qui en tient lieu.
- Le braquage au clavier diminuait déjà avec la vitesse : rien à changer.

**Mesuré après** (`pneus.js`, Grand Prix aux Collines, 10 tours par gomme, usure × 1) :

| Arcade | 1er tour | 5e tour | 10e tour | Falaise | Simulation : température |
|---|---|---|---|---|---|
| Tendres | 36,90 | 39,54 | 39,74 | 4e-5e tour | 100-103 °C |
| Moyennes | 37,51 | 37,91 | 40,50 | 7e tour | 100-103 °C |
| Dures | 37,99 | 38,27 | 40,27 | 9e-10e tour | 97-102 °C |

- Écart neuf entre tendres et moyennes : **0,61 s en Arcade** (1,63 %, avant 0,39 s) et **0,39 s en Simulation** (1,03 %, avant
  0,21 s). Entre moyennes et dures : 0,48 s et 0,40 s.
- Chaque gomme garde son avance jusqu'à sa falaise : au 5e tour, les moyennes sont devant les dures (37,91 contre 38,27 ; avant,
  39,29 contre 39,14). Durées : 1 : 1,6 : 2,25.
- Stock-car sur l'ovale (Simulation) : 96-101 °C, contre 108 °C avant.

**Glisse** (`glisse.js --esp=0,1,2`, dérive maximale au plein braquage) :

| Catégorie | 79 km/h | 144 km/h | 234 km/h | Avant (79 / 144 / 234) |
|---|---|---|---|---|
| Grand Prix | 3,3° | 3,1° | 3,1° | 18,9 / 13,0 / 10,3° |
| Indy | 3,2° | 3,1° | 3,0° | 17,3 / 11,1 / 8,1° |
| Formule électrique | 3,3° | 3,1° | 3,0° | 18,1 / 11,5 / 8,0° |
| GT | 4,0° | 3,9° | 3,9° | 16,3 / 9,9 / 6,7° |
| Stock-car | 4,9° | 4,9° | 4,5° | 14,3 / 8,3 / 5,4° |
| Karting (sans aide) | 20,4° | 13,9° | 9,3° | — |

- Avec l'aide Moyenne : 2,6 à 2,9° dans toutes les catégories, karting compris. Avec l'aide Complète : 1,7 à 2,0°.
- But du § 2.5 atteint : moins de 6° pour une monoplace, sans aide. L'adhérence latérale reste entière (Grand Prix à 144 km/h :
  41,9 m/s² sans aide, 41,5 avec l'aide Complète) ; la voiture perd moins de vitesse dans le virage.

**Courses** (`ai-bench.js`, mêmes 6 graines et 5 courses qu'en A1) :

| Moyennes par course | A4 | B (graines 777 à 505) | A4, 12 autres graines | B, 12 autres graines |
|---|---|---|---|---|
| Contacts (≥ 10 m/s), dont durs | 2,6 (0,5) | 4,2 (0,7) | 2,3 (0,5) | 1,6 (0,3) |
| Chocs contre le mur | 5,2 | 6,2 | 2,7 | 1,3 |
| Hors piste (s) | 2 | 3 | 2 | 1 |
| Dépassements | 117 | 120 | 151 | 156 |
| Talent / place (ρ) | 0,73 | 0,65 | 0,68 | 0,69 |

- Sur les 6 graines habituelles, le stock-car passe de 4,0 à 8,0 contacts et de 4,3 à 11,2 chocs contre le mur, et le GT de 1,0 à 3,8
  contacts.
- J'ai d'abord cherché un coupable en retirant une à une les nouveautés (stock-car et GT, mêmes graines) :
  - sans la fenêtre de stabilité : 8,5 contacts et 11,3 chocs ;
  - avec les anciennes adhérences des gommes : 4,8 et 7,0 ;
  - avec l'ancienne courbe d'usure : 4,3 et 8,3.

  Chaque retouche déplace les chiffres, sans qu'aucune ne ramène le tout.
- Sur 12 autres graines (11 à 22, stock-car et GT), avant et après le lot, le lot B fait mieux ou pareil :
  - stock-car : 1,6 → 1,8 contacts, 4,1 → 2,3 chocs, ρ 0,58 → 0,61 ;
  - GT : 3,1 → 1,3 contacts, 1,3 → 0,3 chocs, ρ 0,78 → 0,78.

  L'écart venait du hasard de ces six courses : en stock-car, ρ va de −0,21 à 0,62 d'une graine à l'autre.
- Tours seuls de l'IA (`ia-trace.js`) inchangés : Grand Prix routier 37,50 s, Vallon 33,32 s, ville 28,70 s, GT 45,48 s, karting
  37,53 s, stock-car 31,60 s.
- `strategie.js` : mêmes arrêts (19, 21 et 21), mêmes plans.
- Sur 20 tours (Grand Prix routier et stock-car), aucune IA ne dépasse la falaise : 0,66 d'usure au plus. En course rapide, l'usure
  est réglée sur la longueur de la course.

**Trouvé en route** :
- La chauffe de la Simulation ne dépendait pas de la gomme : les trois montaient à 106-110 °C, et les tendres y perdaient la moitié de
  leur avance. C'est corrigé.
- Le mode Réaliste comptait la falaise deux fois.
- `races.js`, `determinism.js` et `fiches.js` plantaient quand la voiture du joueur, au pilote automatique, s'arrêtait au stand (pour
  réparer après un accrochage, ici en stock-car sur l'ovale court) : à la sortie des stands, le jeu rend le volant au joueur. Les autres
  bancs reprenaient déjà la main ; ces trois-là aussi maintenant.
- Les six graines de `ai-bench.js` suffisent pour les monoplaces, pas pour le stock-car : vérifier sur d'autres graines avant de
  conclure.

Les bancs existants passent :
- `races.js` (80 courses, 0 erreur, 0 course inachevée), `determinism.js`, `strategie.js`, `reglages.js` (avec le nouveau réglage) ;
- `real-bench.js`, `mfd.js`, `radio.js`, `ui.js --lang=en`, `nav.js`, `sauvegarde.js`, `save-migration.js`, `volant.js`.

`anti-triche.js` garde les deux mêmes échecs qu'en A4, pour le lot E : l'accélération ×2,5 en GT n'est pas vue, et le « ralenti fait
main » est neutralisé sans être sanctionné.

**Limites** :
- Le karting n'a pas de fenêtre propre : sans aide, il dérive de 20° au plein braquage à 79 km/h. L'aide Moyenne, par défaut, le tient
  à 3°.
- Pas d'antipatinage séparé (voir plus haut).
- La falaise ne se voit qu'en course longue ou avec l'usure × 2 : en course rapide, l'usure est réglée pour que les pneus tiennent.

### Lot C · Virages (§ 2.6)

**Avant** (`virages.js --ease=0`, les 27 circuits de Grand Prix) :
- 282 virages sur 288 passaient de la ligne droite au rayon du virage d'un coup : raccordement de 0 m sur tous les circuits.
- 13 des 16 circuits d'origine n'avaient aucun virage rapide (rayon de 150 m ou plus). Aucun circuit ne suivait les règles du Grand Prix
  proposées au § 2.6.

**Ce qui a changé** :
- **Des raccordements dans le constructeur de piste** (`js/03-track.js` : `easeSegs`, `easeGroup`, `easeTable`). Les tracés ne
  changent pas dans les fichiers : la piste est raccordée quand le jeu la construit.
  - La courbure monte en ligne droite (comme une clothoïde) sur 8 m + 0,45 × le rayon, entre 12 et 80 m : 17 m pour une épingle de
    20 m, 33 m à 55 m de rayon, 53 m à 100 m, 80 m dès 160 m.
  - Entre deux virages enchaînés (S, chicane), la courbure passe de l'un à l'autre de la même façon.
  - Une rampe ne prend jamais plus de 80 % d'un virage ni plus de 60 % de la ligne droite voisine.
  - Chaque rampe est découpée en petits arcs de courbure constante (5 m au plus) : 166 morceaux au lieu de 15 pour les Collines.
  - La piste se referme au même endroit : chaque groupe de virages est très légèrement mis à l'échelle (rayons × 0,8 à 1,25) et les
    lignes droites voisines ajustées, avec la plus petite correction possible. L'axe bouge de 0,5 à 2,75 m au plus (Saut-de-Mouton),
    1,5 m le plus souvent. Les tours raccourcissent de 4 à 16 m : la rampe coupe un peu le virage, comme sur un vrai circuit.
  - Les virages relevés n'y passent pas : ovales, roval, l'épingle relevée de la Boucle Sauvage, les deux virages relevés des Dunes.
    Les kartodromes ont des rampes courtes (12 à 20 m).
  - Tout ce qui est placé sur le tracé d'origine suit la nouvelle piste : rails et leurs zones, tunnels, gorge, rivière, décor, relief,
    bosses, zones de terre, tour joker (`Track.segPos`, `Track.sOfU` ; utilisés dans `03b-pits.js`, `04g-barriers.js`, `05g-cats2.js`,
    `05h-tracks3.js`, `05i-tracks4.js`, `15p-cats2.js`, `15zzzb-lieux.js`). Chaque point de l'ancien axe, tous les 2 m, est projeté sur
    le nouveau : les repères bougent de 1,8 m au plus (`raccords.js`).
  - `Track.ease = false` rend l'ancienne piste, au bit près, pour comparer.
- **Cinq virages élargis** (`tools/audit/elargir.js`). Un virage seul entre deux lignes droites garde son sommet, prend un plus grand
  rayon, et les deux lignes droites raccourcissent d'autant. Ni le virage 1, ni le dernier (la ligne des stands garde sa longueur), ni
  ceux qui suivent les plus longues lignes droites (les gros freinages, là où l'on dépasse), ni les épingles :

  | Circuit | Virage | Rayon avant | Rayon après |
  |---|---|---|---|
  | Circuit des Collines | 6 | 70 m | 200 m |
  | Collines (court) | 3 | 70 m | 200 m |
  | Collines (long) | 6 | 70 m | 200 m |
  | Viaduc des Gorges | 3 | 60 m | 240 m |
  | Circuit des Cyprès | 7 | 70 m | 190 m |

- **Deux circuits de Grand Prix vraiment rapides** (`js/05r-circuits7.js`), dessinés selon les règles :
  - **Autodrome des Grands Prés** (5,0 km, en pleine campagne, plat) : longue ligne des stands, grande courbe rapide, ligne droite de
    900 m, un S rapide, deux épingles. 3 épingles, 3 moyens, 5 rapides, 1 courbe à fond.
  - **Circuit des Hautes-Crêtes** (4,9 km, sur une crête, 35 m de dénivelé) : S rapides qui montent, épingle au sommet, longue descente.
    2 épingles, 1 lent, 3 moyens, 4 rapides, 1 courbe à fond, ligne droite de 750 m.
  - Ouverts au Grand Prix, au GT, aux hypercars, aux prototypes et à la Formule régionale (les Grands Prés aussi à l'Indy) ; un
    Grand Prix chacun en carrière ; noms traduits en anglais.
  - Temps de référence réglé en Formule GP (`lapCat`) à 1,1 × le tour moyen d'une course de 4 tours.
- **Règles de tracé vérifiées** (`virages.js`) : familles de virages (épingles < 30 m, lents 30-50, moyens 50-150, rapides 150-400,
  à fond au-delà), règles du Grand Prix, ligne droite de 700 m. Les circuits de ville et les routes de montagne suivent les rues ou la
  pente : ils sont comptés à part, comme en vrai.

**Après** (`virages.js`) :
- 4 virages sur 290 passent encore d'un coup : les trois virages relevés laissés de côté exprès, et un S du Mont-Belvédère aux arcs
  trop courts (saut 0,6 au lieu de 1).
- Raccordement médian de 10 m (Port-Azur, tout en épingles) à 34 m (Cyprès), 20 m sur le circuit médian.
- Règles du Grand Prix : 2 circuits permanents sur 21 (les deux nouveaux) ; 6 circuits de ville ou de montagne à part.

**IA seule en piste** (`ia-trace.js`, niveau 100) :

| Circuit | Lot B | Lot C |
|---|---|---|
| Grand Prix, Collines | 37,50 s | 35,54 s |
| Grand Prix, Vallon | 33,32 s | 33,18 s |
| Grand Prix, ville | 28,70 s | 28,70 s |
| GT, Collines | 45,48 s | 42,85 s |
| Karting, Tilleuls | 37,53 s | 37,06 s |
| Stock-car, ovale | 31,60 s | 31,60 s |
| Grand Prix, Grands Prés | — | 63,64 s |
| Grand Prix, Hautes-Crêtes | — | 62,37 s |

- Les Collines gagnent 2 s : le tour fait 63 m de moins et le virage 6 passe en courbe rapide. L'ovale ne change pas (virages relevés).
- L'IA reste à 0,7 à 2,7 % du tour optimal (2,3 % aux Grands Prés, 2,7 % aux Hautes-Crêtes), sans un mètre hors des limites.

**Courses** (`ai-bench.js`) :

| Moyennes par course | B, 6 graines (777 à 505) | C, 6 graines | B, 12 autres graines | C, 12 autres graines |
|---|---|---|---|---|
| Contacts (≥ 10 m/s), dont durs | 4,2 (0,7) | 4,9 (0,5) | 2,9 (0,4) | 3,4 (0,4) |
| Chocs contre le mur | 6,2 | 6,3 | 1,6 | 1,4 |
| Hors piste (s) | 3 | 3 | 3 | 4 |
| Dépassements | 120 | 126 | 113 | 125 |
| Talent / place (ρ) | 0,65 | 0,65 | 0,70 | 0,68 |

Les 6 graines habituelles portent sur les 5 courses d'A1 ; les 12 autres (11 à 22) sur Grand Prix Collines et Vallon, et GT Collines.
- Grand Prix aux Collines : 3,4 → 1,3 contacts sur 12 graines, 2,2 → 1,8 sur 6.
- Vallon : 4,8 → 10,0 contacts sur les 6 graines, à cause d'une seule course ; 3,9 → 4,6 sur les 12 autres.
- GT aux Collines : 1,3 → 4,4 contacts sur 12 graines (3,8 → 2,7 sur 6). Ils ont lieu au freinage de la chicane, qui suit maintenant le
  virage élargi : on y arrive plus vite et groupés, et c'est devenu un point de dépassement. Une course sur 12 y finit en carambolage :
  deux GT arrivent de front à 195 km/h (voir les limites).
- Nouveaux circuits (3 graines, 2 tours en 150 s) :
  - en Grand Prix, 6,0 et 7,0 contacts, comme les autres grands circuits (Boucle Sauvage 7,0, Trois Vallées 9,0) ;
  - en GT aux Grands Prés, 12,3, contre 4,3 au Parc Royal ;
  - ils ont lieu au premier freinage après le départ et au bout de la ligne droite de 900 m, là où l'on dépasse (176 dépassements en
    GT, contre 123 au Parc Royal) ; presque tous légers (0,3 dur par course).
- `strategie.js` : mêmes plans ; 20, 21 et 23 arrêts au lieu de 19, 21 et 21 (la course change avec le tracé).

Les bancs existants passent :
- `races.js` (80 courses, 0 erreur, 0 course inachevée), `determinism.js` (10 sur 10), `qualifs.js` (avec les 260 départs lancés),
  `reprise.js` (28 scénarios, 0 choc) ;
- `strategie.js`, `reglages.js`, `real-bench.js`, `mfd.js`, `radio.js`, `nav.js`, `sauvegarde.js`, `save-migration.js`, `volant.js` ;
- `ui.js --lang=en` : les mêmes 24 textes sans traduction qu'avant (des abréviations de noms) ; les deux nouveaux circuits sont traduits.

`anti-triche.js` garde les deux mêmes échecs qu'en A4 et en B, pour le lot E : l'accélération ×2,5 en GT n'est pas vue, et le
« ralenti fait main » est neutralisé sans être sanctionné.

**Trouvé en route** :
- La première version laissait quatre chicanes symétriques sans raccordement (Collines, Collines court, Quartier des Halles,
  Saut-de-Mouton : huit virages) : sans décalage latéral ni angle total, une des deux équations de fermeture devenait « 0 = 0 » et le
  calcul renonçait. Un rien de régularisation la neutralise.
- **Départ lancé des qualifications** (`js/15zzy-qualifs.js`, `flyStart`) : il cherchait le début d'une ligne droite par un seuil de
  courbure (rayon de plus de 350 m). Avec les raccordements, ce seuil tombe dans la sortie d'une courbe : au Mont-Belvédère, la voiture
  partait à 210 km/h alors que la piste tournait encore de 5°, et sortait sans un coup de volant (`qualifs.js`, partie F). Le départ
  avance maintenant jusqu'au vrai début de la ligne droite : les 260 départs restent en piste.
- La première table de correspondance cherchait chaque point pas à pas (29 essais) : +0,47 s au chargement du jeu, qui construit les
  65 circuits pour leurs vignettes. Elle avance maintenant le long de la tangente (2 ou 3 pas) : +68 ms (416 → 484 ms). En course, la
  recherche de la position sur la piste coûte 1,9 µs au lieu de 1,5 µs sur la Boucle Sauvage (364 morceaux) : négligeable.
- Les temps de référence des circuits (durée des courses, minutes affichées, objectifs des sponsors, médailles du chrono) sont justes :
  en Grand Prix, la référence vaut 1,04 à 1,24 fois le tour moyen d'une course, 1,12 en médiane (`tours-ref.js`, nouvel outil).
- `virages.js --ease=0` modifie le jeu en marche : l'anti-triche le voit et coupe l'envoi en ligne. C'est attendu.

**Limites** :
- Seuls les deux nouveaux circuits suivent toutes les règles du Grand Prix. Les 19 autres circuits permanents gardent leur tracé (le
  redessiner changerait des circuits que l'on connaît) ; l'élargissement leur ajoute au plus un virage rapide, et `elargir.js` ne
  trouve plus d'autre virage à élargir sans toucher au virage 1, au dernier ou aux gros freinages.
- Le Vallon n'a pas changé : ses virages sont soit enchaînés, soit au bout des gros freinages.
- Les records du monde et les fantômes des cinq circuits élargis datent de l'ancien tracé. Les contrôles du serveur passent toujours
  (75 % de la longueur, 85 % du tour parfait ; le tour parfait des Collines est 6 % plus rapide et le tour fait 63 m de moins). Une
  remise à zéro de ces tableaux se fait côté serveur, si on la veut.
- Les virages relevés n'ont pas de raccordement.
- En GT, deux voitures qui arrivent de front à une chicane ne savent pas laquelle doit céder : c'était rare, la chicane des Collines le
  rend plus fréquent. À traiter avec les règles de course du lot E.

### Lot D · Chronos, secteurs et DRS (§ 2.7, § 2.8)

**Avant** :
- Les secteurs de chaque voiture étaient chronométrés, mais en course on ne les voyait que dans le classement plein écran (Tab).
- En qualifications, un secteur plus lent était en rouge. Le classement plein écran ne colorait pas les secteurs plus lents.
- Rien n'annonçait le meilleur tour au joueur. Il y avait seulement le bandeau « MEILLEUR TOUR » de l'habillage télé et le ◷ violet
  sur la tour.
- Le DRS s'ouvrait tout seul. Il n'avait aucun réglage, ne servait qu'au Grand Prix, et son volet ne bougeait pas.
- L'effet du DRS passait par une surcouche de `stepCar`, et le mode attaque de la Formule E avait son propre écouteur de touche.

**Ce qui a changé** :
- **Chronos de la course** (`js/15-game.js`, `progress`) :
  - chaque secteur bouclé est classé au moment où il se termine : violet (meilleur de la course), vert (meilleur du pilote) ou jaune
    (plus lent) ;
  - la course retient le meilleur temps de chaque secteur avec son auteur, et le meilleur tour avec son auteur ;
  - les tours lancés et les tours partiels n'en font pas partie (départ lancé, retour au stand, tour entamé en pilote automatique).
- **Encart « Meilleurs secteurs »** (`js/15zzb-classement.js`, `chrono`) :
  - il donne le meilleur S1, S2 et S3 avec le pilote, le meilleur tour et son pilote, le tour idéal (somme des trois meilleurs secteurs)
    et ton tour idéal, avec l'écart en plus ;
  - il apparaît après le premier secteur bouclé, en course seulement : ni en qualifications, ni dans les épreuves spéciales ;
  - réglage « Meilleurs secteurs » dans Affichage, activé par défaut, sauf sur écran tactile où la place manque ;
  - il est caché sur les écrans de moins de 520 px de haut ;
  - il se déplace et se règle dans l'éditeur d'affichage, comme les autres encarts. Préréglages : oui pour Standard, Télé et Complet ;
    non pour Essentiel, Minimal et Ovale.
- **Tes secteurs sous ton chrono** (`chips`) :
  - S1, S2 et S3 se colorent dès que tu boucles chaque secteur ;
  - ceux du tour d'avant restent affichés en pâle jusqu'à ce que tu les refasses ;
  - à l'arrivée, ton dernier tour reste en couleur.
- **Quatre colonnes sur la tour de classement** (touche G, bouton R3, clic sur l'en-tête ; réglage « Colonne du classement ») :
  - écart au leader ;
  - intervalle avec la voiture de devant ;
  - dernier tour : en violet si c'est le meilleur tour de la course, en vert si c'est le meilleur du pilote ;
  - secteurs : trois barrettes colorées par pilote, en pâle pour le tour d'avant.
- **Meilleur tour** :
  - ton « meilleur » passe en violet quand tu as le meilleur tour de la course ;
  - le message de fin de tour l'annonce (« meilleur tour en course ») ;
  - l'ingénieur le dit à la radio, à partir du 3e tour (deux phrases, traduites).
- **Jaune au lieu de rouge**, comme à la télé : dans le bandeau des qualifications et dans le classement plein écran.
- **DRS réglable** (`js/15n-race.js`, `Drs.cfg`) : huit réglages dans Course. Les sept derniers n'apparaissent que si le DRS est actif.

  | Réglage | Choix | Par défaut |
  |---|---|---|
  | DRS | Désactivé, Automatique, À la touche | À la touche (Automatique sur écran tactile) |
  | Écart à la détection | 0,5 · 0,8 · 1,0 · 1,2 · 1,5 s | 1,0 s |
  | À partir du tour | 1 à 5 | 3 |
  | Nombre de zones | 1 à 4 | 3 |
  | Longueur minimale d'une ligne droite | 150 · 220 · 300 · 400 m | 220 m |
  | Force | Faible (1,0 m/s², plafond × 1,04), Normale (1,5 m/s², × 1,06), Forte (2,2 m/s², × 1,08) | Normale |
  | Sous la pluie | Fermé, Autorisé | Fermé |
  | Catégories | Grand Prix, Monoplaces, Toutes | Grand Prix |

  - Les valeurs par défaut redonnent exactement l'ancien DRS, sauf le mode « à la touche » et la pluie.
  - Jamais de DRS sur un ovale, même avec « Toutes » (virages relevés, aucun virage à droite) ; ni en terre, en drift, en derby ou en
    Formule E (elle a son mode attaque).
  - Piste mouillée : la direction de course le ferme dès que l'eau dépasse 30 %, sauf si on l'autorise.
- **À la touche** :
  - une seule action « DRS / mode attaque / push-to-pass » : touche X (réassignable dans Commandes), bouton X de la manette, ou un
    appui sur le repère DRS sur écran tactile ;
  - le bouton X ne sert plus de frein : le frein reste sur la gâchette gauche et le bouton B ;
  - le même bouton déclenche le mode attaque en Formule E (l'ancien écouteur de la touche X est retiré) ;
  - en mode à la touche, le DRS autorisé ne s'ouvre que si tu appuies, dans la zone ou juste avant ;
  - il se referme au premier freinage, à la fin de la zone ou à un nouvel appui ;
  - la première fois de la course où il est autorisé, un message dit quoi faire (« DRS autorisé : appuie sur X pour l'ouvrir », avec la
    touche choisie, ou le bouton de manette, ou le repère tactile) ;
  - si tu appuies alors qu'il n'est pas autorisé, un message dit pourquoi (drapeau jaune, piste mouillée, tour d'activation, écart trop
    grand) ;
  - les adversaires décident seuls, comme avant ;
  - en pilote automatique, le DRS de ta voiture s'ouvre tout seul.
- **Repère DRS en quatre états** :
  - pâle : fermé pour la course (drapeau jaune, pluie, avant le tour d'activation) ;
  - gris : disponible ;
  - vert : autorisé. Il pulse quand tu es dans la zone et qu'il faut appuyer (sans animation si le système demande moins de
    mouvement) ;
  - vert plein : ouvert.
- **L'effet est dans `stepCar`** (`js/05-car.js`). La surcouche est retirée, et la poussée et le plafond suivent le réglage « Force ».
- **Le volet s'ouvre** (`js/05f-gp.js`, `drsFlap`) :
  - le volet supérieur de l'aileron arrière du Grand Prix pivote autour de son bord de fuite, de 0,45 rad (26°) ;
  - il s'ouvre en 0,1 s et se referme un peu plus vite ;
  - les sommets sont tournés sur place et les normales suivent, sans maillage de plus, et le volet revient exactement au repos ;
  - c'est actif dès le niveau de détail 1 (60 sommets ; 108 au niveau 2), et pas si l'aileron est arraché.
- **Push-to-pass** pour les monoplaces d'ovale (carrosserie Indy) :
  - réglage « Push-to-pass », activé par défaut ;
  - la réserve fait environ 12 % de la durée de course, arrondie à 5 s, entre 20 et 200 s (45 s pour 7 tours sur l'ovale) ;
  - un appui donne 15 s au plus de vitesse de pointe × 1,035 et d'accélération × 1,08 ; un second appui l'arrête ;
  - pas au premier tour, ni sous drapeau jaune, ni au stand ;
  - le repère affiche « P2P » et les secondes qui restent ;
  - l'IA s'en sert : jusqu'à 8 s, en ligne droite, quand elle est à moins de 0,9 s de la voiture de devant ou qu'on l'attaque, sans
    dépasser sa part de réserve pour les tours qui restent ; elle vide tout au dernier tour ;
  - l'écran du volant (MFD) et le tableau de bord l'affichent.
- **Écran du volant** : la page DRS donne le mode (automatique ou à la touche), le tour d'activation, l'écart, et la réserve de
  push-to-pass.

**Après** (`secteurs-drs.js`, nouveau banc : Grand Prix aux Collines, 20 voitures, 300 s de course, puis des courses courtes pour le
DRS et le push-to-pass) :
- S1 + S2 + S3 = le tour, sur 128 tours relevés au fil de la course.
- Les meilleurs secteurs de la course ne battent jamais ceux de leur auteur. Le meilleur tour de la course est le plus petit des
  meilleurs tours (36,158 s). Le tour idéal (35,927 s) lui est inférieur.
- Encart : 6 lignes, 4 temps en violet. Sous ton chrono : 38 relevés en couleur, le dernier tour gardé à l'arrivée. Tour de
  classement : 4 derniers tours et 60 barrettes en couleur.
- **À la touche** : autorisé mais fermé sans appui (repère qui pulse, message « DRS autorisé : appuie sur X pour l'ouvrir »), ouvert à
  l'appui, refermé au premier freinage jusqu'à la prochaine détection.
- **Automatique** : ouvert sans appui. **Piste mouillée** : fermé, ouvert avec « Autorisé ». **Drapeau jaune** : fermé.
- IA : 131 ouvertures relevées, toujours dans une zone, après une détection sous l'écart réglé, à partir du tour réglé.
- Gain en bout de zone (490 m, partie à 200 km/h) : 10,4 · 15,6 · 22,9 km/h pour Faible, Normale et Forte.
- Volet : 60 sommets, bord d'attaque relevé de 9 cm, retour au repos à 5 × 10⁻⁷ près.
- Réglages :
  - GT sans DRS, sauf avec « Toutes » ;
  - 1 zone → 1, 4 zones → 4 ;
  - longueur minimale 400 m → zones de 590 et 570 m ;
  - « Désactivé » coupe tout ;
  - ovale sans DRS, même avec « Toutes ».
- Push-to-pass : réserve de 45 s pour 7 tours, vitesse de pointe × 1,035 à l'appui, 2 s consommées en 2 s, arrêté au second appui ;
  l'IA s'en sert (588 s sur toute la grille).
- Aucune erreur de page.

Les courses de l'IA ne changent pas (`ai-bench.js`, 6 graines) : 4,9 contacts (0,5 dur) par course, 125 dépassements, ρ 0,65, contre
4,9 (0,5), 126 et 0,65 au lot C. L'IA avait déjà le DRS automatique, avec la même force.

Les bancs existants passent :
- `races.js` (80 courses, 0 erreur, 0 course inachevée), `determinism.js` (10 sur 10), `qualifs.js` (260 départs lancés) ;
- `strategie.js` (20, 21 et 22 arrêts, contre 20, 21 et 23), `standings.js` (les quatre colonnes, avec captures), `mfd.js`, `tele.js`,
  `nav.js`, `reglages.js`, `real-bench.js`, `volant.js`, `sauvegarde.js`, `save-migration.js` ;
- `ui.js --lang=en` : les mêmes 24 textes sans traduction qu'avant (des abréviations de noms) ;
- `radio.js` et `temps-forts.js`, après les corrections ci-dessous.
- `anti-triche.js` garde les deux mêmes échecs qu'en A4, B et C, pour le lot E : l'accélération ×2,5 en GT n'est pas vue, et le
  « ralenti fait main » au contre-la-montre est neutralisé (temps de jeu / temps réel 0,78) sans être sanctionné. Le banc complet
  dépasse maintenant ses 20 minutes : la partie D (hors ligne) se relance seule avec `--skip=A,B,C`.

**Trouvé en route** :
- Le mode attaque de la Formule E était lié en dur à la touche X : on ne pouvait pas le réassigner, et il n'avait pas de bouton de
  manette. Il passe maintenant par la nouvelle action, comme le DRS et le push-to-pass.
- Sur manette, le bouton X était un troisième bouton de frein, en plus de B et de la gâchette gauche. C'est lui qui devient le bouton
  du DRS.
- Le classement plein écran colorait les secteurs en violet et en vert, mais pas les plus lents. Ils sont maintenant en jaune, comme
  partout ailleurs.
- `radio.js` a attrapé une erreur de ce lot : en ajoutant les phrases du meilleur tour, les phrases « Joli dépassement, tu es P{n} »
  s'étaient retrouvées dans un commentaire, et la radio annonçait « gain ». Corrigé.
- `temps-forts.js` échouait depuis le 17 décembre, avant l'audit : il remplaçait des fonctions du jeu après le chargement, l'anti-triche
  y voyait une modification (« jeu modifié (fn:carOut) ») et chaque course comptait une erreur. Le banc pose maintenant ses relevés
  avant la fin du chargement, au moment où l'anti-triche relève les fonctions.
- `anti-triche.js`, partie D : le cas « table des disciplines » échouait une fois sur deux. Le banc attendait 2,3 s fixes alors que
  les tables ne sont relues que toutes les 2 s, et il modifiait `DISC.gp.grip`, une clé qui n'existe pas. Il modifie maintenant la
  vraie adhérence (`DISC.gp.k.grip`) et attend la détection jusqu'à 5 s. Le jeu, lui, voyait bien la retouche (vérifié à part).
- En relisant la sauvegarde pour le lot suivant : les offres d'écuries perdent leur statut (1er ou 2e pilote), leur objectif et leur
  catégorie au rechargement. Corrigé au lot J.

**Limites** :
- Seul le Grand Prix a un volet animé. La Formule régionale et l'Indy (avec « Monoplaces ») ont le DRS, mais leur aileron ne bouge
  pas ; le niveau de détail 0 non plus.
- Les ralentis et le retour en arrière ne gardent pas la position du volet : il est fermé à la relecture.
- Sur manette, le bouton X ne freine plus. Un joueur qui freinait avec X doit passer au bouton B ou à la gâchette.

### Lot J · Intersaison et générations de voitures (§ 2.16)

**Avant** (mesuré par `tools/audit/intersaison.js`, § 2.16) :
- Un seul écran de fin de saison : les primes de fin de saison et un « TOTAL » qui ne comptait qu'elles (« +9 600 € » pour un solde
  passé de 5 500 € à 152 660 €). Puis le panneau des offres, le panneau du sponsor de saison et le récit, à la suite, sans retour.
  Le récit « Les écuries s'intéressent à toi » arrivait après les offres.
- Le jeu calculait le duel avec le coéquipier, le passage de 1er à 2e pilote, l'objectif de l'écurie, mais ne les montrait pas.
- L'argent ne servait plus à rien après la 2e saison de Grand Prix (1,09 million à la 5e saison). Le garage, rempli une fois,
  restait rempli, et il suivait le pilote d'une catégorie et d'une écurie à l'autre (garage rempli en karting, intact en Grand
  Prix : 386 km/h contre 357 pour la meilleure IA).
- La force des écuries revenait chaque saison de 20 % vers sa valeur de départ : l'écurie du joueur restait 6e sur 7 avec cinq
  titres de suite. Un champion ne recevait que des offres de 2e pilote.
- Le règlement était tiré au sort chaque année, sans annonce ; « nouvelle génération » n'était qu'un chiffre, en stock-car seulement.
- Les primes de sponsor ignoraient l'économie de la catégorie (1 500 à 2 500 € en karting, plus que le championnat).
- La sauvegarde perdait le statut, l'objectif et la catégorie des offres d'écuries, et n'en gardait que trois (trouvé au lot D).

**Ce qui a changé** :
- **Cinq écrans courts** (`js/15zzzc-intersaison.js`, ouverts par `Game.showSeason`, modifiée sur place dans `js/15-game.js`) :
  1. **Bilan sportif** : classement final, victoires, podiums et pôles, place de ton écurie chez les constructeurs, duel avec le
     coéquipier (qualifications et courses), objectif de l'écurie (réussi ou non), statut avant et après, objectif du sponsor ;
     classements pilotes et constructeurs.
  2. **Finances** : recettes (salaire, gains en course, sponsors, produits dérivés, primes de fin de saison avec leur détail),
     dépenses (garage, préparateur, agent, volant payant, frais de course), solde de début et de fin, différence, et la saison
     d'avant pour comparer. « À quoi sert ton argent » le dit en quatre lignes.
  3. **Contrats** : ton contrat, les offres d'écuries (catégorie, force et qualités de la voiture, statut, durée, salaire, objectif,
     bouton SIGNER) et le sponsor de saison (trois au choix, bouton CHOISIR), sur le même écran. Le récit de fin de saison passe
     **avant** cet écran.
  4. **Ce qui change** : génération et règlement, ta voiture de la nouvelle saison (niveaux gardés, niveaux perdus), hiérarchie des
     écuries avec ▲▼ par rapport à la saison d'avant, retraites et nouveaux pilotes.
  5. **Pré-saison** : ta voiture (écurie, génération, place attendue, qualités, vitesse de pointe), des essais d'hiver facultatifs
     (+30 points de développement, une fois par saison) et tes objectifs.
  - Barre d'étapes cliquable (on revient sur un écran déjà vu), RETOUR, PASSER (les offres restent dans ÉCURIE), SUIVANT et Entrée.
  - L'étape en cours est gardée dans la sauvegarde : un rechargement reprend au même écran, sans rejouer le récit.
  - Le mode histoire garde son propre bilan (`js/15zq-histoire.js`).
- **La voiture appartient à l'écurie** (`js/13k-intersaison.js`) :
  - le garage (améliorations de chaque modèle) et les départements de R&D sont rangés par catégorie et par écurie ; changer d'écurie
    ou de catégorie, c'est prendre la voiture de la nouvelle écurie ; y revenir, c'est retrouver la sienne (16 voitures gardées) ;
  - chaque saison, une **nouvelle voiture** garde 60 % de l'acquis en règlement stable (niveau 5 → 3, 3 → 2, 1 → 1), 20 % lors d'une
    nouvelle génération, plus ce que l'écurie a préparé.
- **Générations de voitures** (chiffres inventés, à régler) :
  - chaque catégorie suit un cycle de 3 à 5 saisons, tiré par carrière ; la dernière saison, la suivante est annoncée (écran 4 et
    message de la Fédération) et l'écurie choisit la part de son travail qui la prépare : 0, 25 ou 50 % des points de
    développement de la saison, pour garder 20, 40 ou 60 % de l'acquis ; les écuries adverses font leur propre choix ;
  - une génération change toutes les voitures du plateau (vitesse de pointe, accélération, adhérence, freinage, usure, masse,
    aspiration) et leur silhouette (largeur, hauteur, longueur), et rebat la hiérarchie (écarts réduits de moitié, préparation et
    hasard) ;
  - huit familles, trois générations chacune :
    - Grand Prix : ailerons fins, effet de sol, hybride légère ;
    - Formule E : première électrique, batterie de puissance, nez effilé ;
    - monoplaces (Indy, Formule régionale) : monoplace d'origine, châssis carbone, aéro simplifiée ;
    - ovale (stock-car, late model, camions, légendes, super-modifiés, rétro) : voiture d'origine, châssis commun, moteur bridé ;
    - route (GT, endurance, hypercar) : balance d'origine, nouvelle balance de performance, silhouette longue ;
    - terre (modifiés, sprint, midget, rallycross) : voiture d'origine, carrosserie haute, moteur scellé ;
    - drift : voiture d'origine, grand angle, châssis allégé ;
    - karting : kart d'origine, châssis rigide, moteur à boîte ;
    - les engins de foire (démolition, tondeuses, monster trucks) n'en ont pas ;
  - les grands changements du règlement de la Fédération (pertes d'acquis, écarts resserrés) n'arrivent plus qu'avec une génération ;
    les autres années, seulement de petites règles (gel, plafond, balance) ;
  - en **course rapide**, une ligne « Génération » choisit la voiture d'origine ou une génération suivante ; en ligne, tout le monde
    a la voiture d'origine.
- **L'argent du pilote sert au pilote** (garage, carte « TON PILOTE ») :
  - préparateur physique et simulateur : +120 XP dans la compétence choisie ;
  - agent, pour une saison : +5 de reconnaissance auprès de toutes les écuries, salaires des offres +15 %, une offre de plus ;
  - volant payant (écran Contrats) : une écurie plus forte que la tienne te prend comme 2e pilote, sans salaire, contre un apport ;
  - les prix suivent ce que gagne un pilote de tête dans la catégorie : le gain d'une victoire, relevé à chaque course (longueur de
    la course, difficulté, économie de la catégorie), fois le nombre de manches, fois 0,6. La séance coûte 6 % de cette somme
    (+50 % par niveau de la compétence), l'agent 12 %, le volant payant 30 % plus l'écart de force entre les deux écuries.
- **Des offres méritées** (`js/13g-pilote.js`) : le champion reçoit une offre de 1er pilote de la meilleure écurie (hors la sienne)
  et son renouvellement passe 1er pilote ; sur le podium, une grande écurie qui le connaît bien peut aussi le prendre comme 1er
  pilote. Six offres au plus.
- **La hiérarchie suit les résultats** (`js/13b-meta.js`) : une écurie qui finit mieux classée chez les constructeurs que sa voiture
  ne le laissait prévoir progresse (jusqu'à +0,05), une écurie qui déçoit recule ; le retour vers la force de départ passe de 20 % à
  8 % par saison.
- **Gains à l'échelle de la catégorie** : primes de sponsor de saison et par course, gains de place, de dépassement et de rival
  multipliés par l'économie de la catégorie (karting 0,25, Grand Prix 2,2…).
- **Comptes de la saison** : chaque recette et chaque dépense est comptée (`c.fin`), pour l'écran Finances.
- `Dev.season` est appelée par `Career.endSeason` : l'ancienne surcouche de `js/13i-dev.js` est retirée.

**Après** (`intersaison.js --cats=gp,stock,gt,kart --seasons=6`, les deux profils de § 2.16, six saisons ; les cinq écrans parcourus
par de vrais clics à chaque fin de saison, récit compris ; tous les critères de réception passent) :

| Critère (§ 2.16) | Mesure |
|---|---|
| L'argent a encore un usage | Le pilote fort dépense tout : en Grand Prix, 72 achats au garage (1,34 million) et 55 séances de préparateur plus l'agent (2,06 millions) en six saisons ; il finit avec 45 000 €, 0,1 saison de recettes (avant : 1,09 million qui dormait à la 5e saison). Même chose en stock-car (6 600 € à la fin), en GT (60 000 €) et en karting (37 000 €). |
| Aucune amélioration ne passe d'une catégorie à l'autre | 5 changements de catégorie (GT → endurance → hypercar ; karting → Formule régionale → Formule E → Grand Prix) : chaque fois garage 0000 et R&D à zéro en arrivant. Le pilote fort du karting arrive en Grand Prix à −0,89 % de la meilleure IA en vitesse de pointe (avant : +8 %, 386 km/h contre 357). |
| À garage égal, jamais plus de 2 % d'avance | Au pire −0,89 % en pointe et +0,09 % en adhérence (karting, saison 4). Avec un garage plein, le pilote fort a environ +2,5 % sur la meilleure IA (Grand Prix, saison 6 : 390 contre 381 km/h, 39,6 contre 38,6 d'adhérence). |
| Un champion reçoit une offre de 1er pilote | 19 titres, et chaque fois au moins une offre de 1er pilote. |
| Une génération sur un cycle complet | Dans les quatre catégories : annonce, puis nouvelle génération la saison suivante (stock-car : châssis commun ; GT : nouvelle balance de performance ; karting : châssis rigide). En Grand Prix, le pilote moyen voit deux cycles de trois saisons ; chez le pilote fort, l'effet de sol arrive à la 5e saison : meilleure IA 384 → 373 km/h, adhérence 36,7 → 38,5 (+5 %), écart entre les écuries 0,59 → 0,44, et son écurie, qui avait préparé (25 %), garde 40 % de l'acquis au lieu de 20 %. |

Autres mesures :
- **La hiérarchie bouge** : l'écurie du pilote fort en Grand Prix passe de 0,42 (9e sur 11) à 0,63 (5e) en six saisons, avec quatre
  titres (avant : 6e sur 7 pendant cinq saisons, même avec cinq titres). Le pilote moyen, lui, reste 9e à 10e.
- **Le volant payant** devient un vrai choix : en Grand Prix, la place chez Delta (meilleure écurie) coûte 111 800 € au pilote moyen
  qui en a 79 000 à la fin de sa 1re saison ; un an plus tard, il peut s'offrir celle de Zénith (114 000 € pour 170 000).
- **Les prix suivent la catégorie** : une séance de préparateur coûte de 50 € (karting, pilote moyen) à 62 000 € (Grand Prix Élite,
  compétence déjà haute) ; l'agent de 150 € à 35 000 €.
- Le pilote moyen, qui n'achète rien, garde son argent : 530 000 € en six saisons de Grand Prix, 139 000 € en stock-car.

Les bancs existants passent :
- `pilote.js`, `sauvegarde.js`, `garage.js`, `achats.js`, `ecurie.js`, `developpement.js`, `story.js`, `weekend.js`,
  `determinism.js` (10 sur 10), `races.js` (80 courses, 0 erreur, 0 course inachevée), `standings.js` ;
- `ui.js --lang=en` : les mêmes 24 textes sans traduction qu'avant (des abréviations de noms) ; tous les textes du lot sont traduits ;
- `recit.js` et `save-migration.js`, après les corrections ci-dessous.

**Trouvé en route** :
- L'économie du pilote était calculée sur l'échelle des salaires, alors que l'argent vient surtout des gains en course : en Grand
  Prix Élite, 600 000 à 800 000 € par saison pour une séance de préparateur à 700 €, un agent à 3 950 € et un volant payant à
  33 000 €. Les prix suivent maintenant le gain d'une victoire, mesuré course par course (ci-dessus).
- `recit.js` (partie C, jalons en GT) ne voyait plus le titre : le pilote fort, en forme maximale, changeait d'écurie après la 1re
  saison et gagnait la 2e (P2 puis P1). Il choisit la même écurie qu'avant (Nordik, 4e force), mais avec ce lot la voiture et la R&D
  restent à l'écurie qu'il quitte, et la hiérarchie suit les résultats (Delta, championne, est à 0,94 au départ de la 2e saison) : il
  finit P2, P2, puis P1. Le banc lui donne maintenant trois saisons, avec le même choix d'offres. Essayé d'abord : lui faire prendre
  la meilleure voiture (volant payant chez l'écurie la plus forte) ; il finissait P4 en 2e pilote, derrière le champion en titre.
- `save-migration.js` comptait les blocs neufs du lot (garages par écurie, générations, comptes de la saison, agent, essais d'hiver,
  génération de la course rapide) comme des pertes : ils sont ajoutés à la liste des blocs neufs, à leur valeur de départ seulement.
- `intersaison.js` restait bloqué sur le premier écran pour le pilote fort : ses victoires ouvraient les scènes du récit
  (`#hscene`), que le banc ne fermait pas, et `Game.storyOpen` restait vrai. Le banc les fait maintenant jouer sans écran
  (`Hist.auto`), comme `recit.js`. Il laisse aussi passer les images de l'écran de chargement : le dernier « SUIVANT » construit la
  course suivante et passe par `Loader.run`, qui exécute la suite deux images plus tard. Dans le jeu, les deux étaient déjà justes
  (vérifié à part, écran par écran).
- L'ancienne surcouche de `Career.endSeason` dans `js/13i-dev.js` est retirée : `Dev.season` est appelée directement.
- Vérifié sur captures (ordinateur, téléphone 390 px, anglais) : quand un libellé et sa valeur étaient longs tous les deux (« Sponsor :
  Lumen Horlogerie » et son objectif), les deux passaient à la ligne et s'emmêlaient. Le libellé reste maintenant sur une ligne, la
  valeur passe à la ligne dans sa colonne, alignée à droite, et le nom du sponsor passe dans la valeur.
- Un pilote trop faible quitte le plateau quel que soit son âge (`js/13b-meta.js`, niveau sous 0,1) : l'écran disait « prend sa
  retraite » à 27 ans. Avant 34 ans, il « quitte la compétition ».
- En anglais, les classements écrivaient « 1 wins » (`js/15-game.js`, pilotes et constructeurs) : « 1 win ».

**Limites** :
- En Grand Prix, un pilote moyen qui n'achète rien garde l'argent qu'il gagne (530 000 € après six saisons) : c'est son choix ; la
  vraie destination de l'argent reste l'écurie du pilote-patron (formule B, lot G).
- Les chiffres des générations sont inventés et restent à régler en jeu.
- Casque et livrée à acheter (cosmétique) : pas faits.
- Les anciennes générations se choisissent en course rapide, mais pas encore au musée (« Vitrine »).

### Lot E · Pénalités et commissaires (§ 2.14)

**Avant** :
- Le chiffre de l'audit (aucune pénalité pour l'IA en 10 courses) était faux : `penal.js` courait en règles simplifiées, celles de la
  course rapide par défaut, où les pénalités sont coupées. En règles complètes, sur les mêmes 10 courses : 1 pénalité (un contact en
  Indy) et 4 voitures averties.
- Contacts : la voiture de derrière était toujours fautive dès 2,5 m de retard. Rien ne regardait un coup de frein de celle de devant,
  l'effet domino ou un retour en piste. Deux chocs à plus de 40 km/h, même contre deux voitures différentes, valaient une pénalité.
- Barème : en GT, stock-car, endurance et la plupart des catégories, toute faute valait un passage par les stands, même la 4e sortie
  de piste ou un faux départ. Seules les monoplaces, le kart et quelques séries sans stands avaient des secondes (5 ou 10 s), par des
  surcouches de `Rules.penalize`, `Game.serviceTime` et `Game.progress` dans `js/15zw-monoplaces.js`.
- Un passage non fait dans les 3 tours coûtait un tour entier. Une règle sautée aussi : arrêt obligatoire, deux gommes, relais non
  fait (un tour par relais), tour joker oublié.
- La règle de la ligne jaune valait sur tous les circuits à accotement, routiers compris (où l'accotement n'est que d'un côté), et
  punissait sur-le-champ, sans laisser rendre la place.
- Pendant un passage par les stands, le joueur pouvait s'arrêter à sa boîte : la voiture était réparée et chaussée de pneus neufs, le
  passage devenait un arrêt gratuit.
- Le joueur ne voyait qu'un bandeau « PÉNALITÉ » et un message. Ni le motif détaillé, ni l'incident à revoir.

**Ce qui a changé** :
- **Un seul barème pour toutes les catégories** (`js/15c-rules.js`, `Rules.penalize`, table `Rules.PEN`) :

  | Faute | Sanction |
  |---|---|
  | Vitesse dans les stands, 4e sortie de piste, ligne jaune, place pas rendue, drapeau bleu, faux départ | 5 s |
  | Dépassement sous drapeau jaune, dépassement avant la ligne au départ lancé | 10 s |
  | Contact (selon ce qu'il a coûté, voir plus bas) | 5 ou 10 s ; la 3e pénalité de contact est un passage par les stands, la 4e un stop-and-go |
  | Relais en retard de 2 tours (endurance) | passage par les stands |
  | Arrêt obligatoire, deux gommes, relais sautés | ce que coûte un arrêt, plus 10 s (au moins 15 s) |
  | Tour joker oublié | ce que le tour joker fait perdre, plus 5 s, arrondi aux 5 s (au moins 10 s) |

  - Les secondes se purgent au prochain arrêt : la voiture attend, l'équipe à côté, avant le travail des mécaniciens ; le mini-jeu de
    l'arrêt ne peut pas raccourcir cette attente. Un arrêt abandonné en route garde la pénalité due. Sinon, elles s'ajoutent au temps à
    l'arrivée et les voitures arrivées sont reclassées (`Rules.finishPen`) ; les résultats affichent « dont 5 s de pén. ».
  - Passage par les stands et stop-and-go se font dans les 3 tours. Donnés avec moins de 3 tours à courir, sans voie des stands ou en
    plus d'un autre, ils deviennent 20 s et 30 s ajoutées au temps. Non faits à temps : 30 s et 40 s ajoutées au temps, au lieu d'un
    tour.
  - **Stop-and-go** : arrêt à sa boîte, 10 s, sans pneus, sans carburant, sans réparation. **Passage par les stands** : on traverse
    la voie au limiteur ; le joueur qui s'arrête à sa boîte est prévenu (« pas d'arrêt »), et rien n'est fait sur la voiture.
  - Ce que coûte un passage (`Rules.laneLoss`) : la voie au limiteur contre 85 % de la vitesse de pointe (la voie longe la ligne
    droite des stands), et plus la vitesse moyenne du tour, qui le sous-estimait.
  - Le tour de formation et le départ lancé sont traités dans `Rules.penalize` : les surcouches de `js/15n-race.js` et
    `js/15zw-monoplaces.js` sont retirées.
  - La tour de classement affiche « S&G » pour un stop-and-go à faire et « +5s » pour des secondes dues ; la radio a deux messages de
    plus (stop-and-go, secondes ajoutées à l'arrivée).
- **Le commissaire des contacts** (`Rules.contact`, `fault`, `judge`) :
  - chaque choc d'au moins 4 m/s entre deux voitures est classé sur le moment, avec les vitesses d'avant le choc
    (`js/05-car.js`, `resolveCars`, les garde maintenant), dans cet ordre :
    1. **retour en piste** : celle qui revient du dégagement (sortie depuis moins de 1,2 s, en route vers la piste) est fautive si
       l'autre roulait sur la piste ;
    2. **effet domino** : celle de derrière venait d'être poussée par une troisième (moins de 0,8 s) : pas de faute ;
    3. **par l'arrière** (choc dans l'axe de la piste, ou nez contre arrière sans chevauchement) : celle de derrière est fautive, sauf si
       celle de devant était en tête-à-queue ou arrêtée (accident de course) ou si elle a **freiné sans raison** : vrai coup de frein
       dans la seconde, plus de 6 m/s et 18 % de vitesse perdus, aucune raison (ralenti imposé, limiteur, drapeau bleu, voiture abîmée,
       crevaison, panne d'essence, drapeau jaune ou rouge, trafic dans les 35 m devant elle), et moins de 72 % de ce que permettent
       les 200 m à venir ;
    4. **de côté** : celle qui est venue sur l'autre (au moins 70 % du rapprochement, plus de 1 m/s en travers). Si elle glissait
       (plus de 17° entre son cap et sa trajectoire) ou tournait sur elle-même (plus de 1,2 rad/s) : **perte de contrôle**, punie
       seulement si l'autre est hors d'usage ou le choc très fort. Si c'est celle de devant, seulement quand l'autre était vraiment à sa
       hauteur (un tiers de voiture) : **porte refermée** ; sinon la trajectoire lui appartient. Sinon : **changement de ligne**.
    L'effet domino est aussi vérifié pour celle qui vient de côté ;
  - le jugement tombe 2,5 s plus tard, selon ce que la victime a perdu : 10 s si elle est hors d'usage, si le choc dépasse 14 m/s ou si
    elle part en tête-à-queue à plus de 10 m/s ; 5 s pour un tête-à-queue, une place perdue, une sortie de piste ou 8 % de dégâts ;
    sinon un avertissement (choc d'au moins 6 m/s), et le 2e avertissement vaut 5 s ;
  - au premier tour, seuls les chocs graves sont punis ;
  - le même accrochage (deux voitures, moins de 3 s) n'est jugé qu'une fois, sur le choc le plus fort ;
  - les mêmes règles pour l'IA et le joueur ; l'adversaire que tu as poussé garde sa rancune, comme avant ;
  - le joueur est prévenu (« Incident noté avec #7 : les commissaires regardent »), puis apprend la décision : la sienne, celle de
    l'autre, ou « accident de course, pas de sanction » et « effet domino, pas de sanction ».
- **La décision et son ralenti** (`js/15zzi-temps-forts.js`, `js/15-game.js`, `css/style.css`) :
  - chaque pénalité ou avertissement de contact devient un temps fort « Commissaires », à l'instant du choc, avec un repère jaune dans
    le replay ;
  - s'il te concerne, la proposition « COMMISSAIRES · REVOIR » reste 9 s (touche T, bouton Vue de la manette, toucher) et rejoue
    l'incident au ralenti, caméra sur la victime, pendant que la course attend ;
  - à l'arrivée, un encart « COMMISSAIRES · n pénalités » dans les résultats : tes décisions d'abord, puis les autres ; chacune se
    revoit d'un appui.
- **Place à rendre** au lieu de la pénalité immédiate :
  - sur un ovale, doubler sous la ligne jaune (accotement intérieur) ; sur un circuit routier, doubler avec les roues hors de la piste
    (dans la seconde qui précède) : il y a 6 s pour rendre la place, sinon 5 s ;
  - le joueur est prévenu (« rends la place à #7 ») ; l'IA lève le pied (85 % de ce que la piste permet) et celle qu'elle a doublée
    attaque aussitôt ;
  - la ligne jaune ne vaut plus que sur les ovales.
- **Stands** :
  - vitesse dans la voie : il faut dépasser la limite plus d'une demi-seconde (le temps de freiner pour qui y entre par erreur), et pas
    dans les 1,5 s qui suivent un choc ;
  - l'IA qui s'égare dans la voie pendant un dépassement la traverse au limiteur ;
  - **entrée des stands manquée** (une voiture à côté empêchait de se rabattre) : la voiture renonce et retentera au tour suivant ;
  - **sortie de piste du côté opposé aux stands**, avant la voie : la voiture renonce aussi, au lieu de traverser toute la piste en
    biais vers la voie ; elle reprend la piste prudemment et retentera au tour suivant ;
  - un passage par les stands ne peut plus se changer en arrêt : retenue dans la voie à la hauteur de sa boîte, la voiture était
    servie (pneus, carburant).
- **Anti-triche** (`js/15zzz-arbitre.js`) :
  - accélération : un relevé au-dessus de 1,38 fois la meilleure accélération possible compte double, et la fenêtre passe de 30 s à
    120 s : une GT accélérée ×2,5 n'est vue qu'une fois par ligne droite ;
  - contre-la-montre : le rattrapage du temps fait 8 pas au moins par image, puis d'autres tant qu'ils prennent moins de la moitié
    du temps de l'image (40 au plus), et garde jusqu'à 1 s de retard (avant : 8 pas et 0,5 s).
- **IA** (`js/10-ai.js`) :
  - une voiture à sa hauteur, à moins d'un couloir et demi : l'IA garde sa place en travers et ne suit plus la courbure de la ligne
    (voir « Trouvé en route ») ;
  - **une épave au bord de la piste** (une voiture à moins de 40 % de sa vitesse) : l'IA garde son évitement même quand l'épave est à
    plus de 50 m, quitte la ligne de course en 0,15 s au lieu de 0,7 s, et ne suppose plus qu'une voiture arrêtée va rejoindre sa
    trajectoire ; une voiture plus lente qui roule encore normalement (tour de sortie, retardataire) se double comme avant ;
  - **direction faussée par un choc** (`car.pull`, jusqu'à 22 % du volant) : l'IA tient le volant contre la tirée, et prévoit moins
    d'adhérence dans les virages pris contre elle, où même volant compensé la voiture ne tourne qu'à (1 − |tirée|)^1,25 de sa rotation
    maximale (`speedLimit`) ;
  - **reprise de piste prudente** : le bord de la piste est « pris » si la voiture qui arrive y est, s'y rend (sa cible en travers) ou
    y sera à sa hauteur (sa vitesse en travers), et non plus seulement si elle y est ; quand une voiture arrive, l'épave rentre en
    biais (cible à 1,5 m en travers au plus), plus d'un coup.

**Après** (`penal.js`, 10 circuits de 9 catégories, 2 graines, 20 courses de 4 min en règles complètes ; cas posés à la main ; une
vraie course en GT) :

- **A · 20 courses entre IA** (pilote automatique pour le joueur) :

  | Mesure | Avant (10 courses, même banc, règles complètes) | Après (20 courses) | Seuil |
  |---|---|---|---|
  | Pénalités de l'IA | 1 | 8 | au moins 3 (A1) |
  | Pénalités par course, au plus pour une voiture | 0,1, 1 | 0,5, 1 | au plus 3 et 3 (A2) |
  | Tours de pénalité | possibles (passage non fait, règle sautée) | 0 | 0 (A3) |
  | Incidents jugés, dont punis | ‒ | 35, dont 6 | au plus la moitié (A4) |

  Les 35 incidents : 6 pénalités, 4 avertissements, 8 notés sans suite (simple touchette), 7 accidents de course, 10 effets domino.
  Les 10 pénalités, toutes en secondes : changement de ligne 3, contact 2, dépassement hors de la piste gardé 2, porte refermée 1,
  dépassement sous drapeau jaune 1 (le joueur, en Indy à l'ovale intérieur : voir « Limites »), faux départ 1 (le joueur, en late
  model). Aucune n'a donné de passage par les stands. Avant les corrections de l'IA (voir « Trouvé en route »), le même banc donnait
  14 pénalités de contact pour 38 incidents.
- **B · 22 cas posés à la main** : tous conformes (B1 à B18 avec B10b à B10e) : choc par l'arrière, coup de frein sans raison, freinage
  pour un virage (51 m/s, celle de derrière fautive), changement de ligne, porte refermée, pas à sa hauteur, côte à côte, effet domino
  (dans l'axe et de côté), retour en piste, tête-à-queue devant, perte de contrôle (rien pour une place perdue, 5 s pour un choc très
  fort), dépassement hors de la piste (place rendue : rien, gardée 6 s : 5 s), barème 5 s et 10 s, simple touchette, récidive
  (3e pénalité de contact : passage par les stands), reclassement à l'arrivée, passage non fait (+30 s, aucun tour perdu), passage
  donné à moins de 3 tours de la fin (20 s), plus aucun tour de pénalité dans le code de la direction de course.
- **C · en vraie course** (GT, circuit routier, 5 tours) :

  | Cas | Mesure | Seuil |
  |---|---|---|
  | C1 · passage par les stands | 20,3 s dans la voie, jamais sous 22,1 m/s : pas d'arrêt | fait, sans arrêt |
  | C2 · ce qu'il coûte | 10,7 s (estimation du jeu, `Rules.laneLoss` : 8 s) | moins que les 30 s ajoutées si on l'ignore |
  | C3 · stop-and-go | 10 s à l'arrêt ; usure des pneus 0,092 avant et après, carburant inchangé | 10 s, ni pneus ni carburant |
  | C4 · ce qu'il coûte | 24,1 s | moins que les 40 s ajoutées si on l'ignore |
  | C5 · 10 s purgées à l'arrêt | arrêt de 13,1 s (10 s d'attente, puis le travail), il ne reste rien à purger | une seule fois |
  | C6 · règle d'arrêt sautée | 25 s ajoutées, contre 18,2 s pour un vrai arrêt (26,9 s avec 10 s purgées) | jamais de temps gagné |
  | C7 · l'IA rend la place | rendue en 1,5 s, sans pénalité ni accrochage | rendue, sans sanction |
  | C8, C9 · décision qui te concerne | carte « COMMISSAIRES · REVOIR » ; T ouvre le ralenti sur la victime, puis la course reprend | |

- **Direction faussée** (`tools/audit/direction.js`, nouveau : une voiture sur deux tirée de ±20 % ; 6 circuits, 2 graines, 150 s) :
  116 voitures tirées, 128 saines.

  | Par voiture, en 150 s | Tirées, avant | Tirées, après | Saines, avant | Saines, après | Seuil |
  |---|---|---|---|---|---|
  | Hors piste | 5,57 s | 0,27 s | 0,29 s | 0,00 s | tirées : au plus 0,5 s de plus que les saines |
  | Sorties | 2,57 | 0,12 | 0,09 | 0,00 | |
  | Murs | 3,75 | 0,16 | 0,25 | 0,00 | tirées : au plus 0,3 de plus |
  | Contacts | 1,54 | 0,55 | 0,59 | 0,23 | |
  | Détruites | 7 | 0 | 0 | 0 | aucune tirée |
  | Distance, part des saines | 86 % | 97,3 % | | | au moins 94 % |

  (« avant » : mesuré avec `scratchpad/diag/pull.js` sur le même plateau avant la compensation ; « après » : le banc.)

**Bancs existants** :
- `ecarts.js` : tout passe. Séance de Grand Prix : de la pole au 18e 1,85 % (seuil 2,5 %), tours en piste 0,31 % au-dessus du tour
  seul (seuil 2 %) ; tour seul, coéquipiers et séances simulées inchangés.
- `ai-bench.js` (5 courses × 6 graines, 150 s, commande de l'annexe avec `--seeds=777,101,202,303,404,505 --skip=solo,det`), contre
  le dernier commit (lot J) :

  | course | contacts (≥ 10 m/s), lot J | lot E | murs, lot J | lot E | hors piste (s), lot J | lot E | dépassements, lot J | lot E |
  |---|---|---|---|---|---|---|---|---|
  | gp:road | 1,8 (0,2) | 0,7 (0,0) | 0,7 | 0,2 | 1 | 1 | 88 | 83 |
  | gt:road | 2,7 (0,0) | 2,3 (0,2) | 1,0 | 0,0 | 3 | 1 | 123 | 146 |
  | kart:kart2 | 2,0 (0,0) | 2,3 (0,0) | 14,7 | 14,5 | 0 | 0 | 129 | 137 |
  | stock:inter | 8,0 (1,2) | 10,0 (2,5) | 11,7 | 12,0 | 0 | 0 | 159 | 177 |
  | gp:vallon | 10,2 (1,3) | 13,3 (2,0) | 3,5 | 5,5 | 8 | 11 | 128 | 114 |
  | **moyenne** | 4,9 (0,5) | 5,7 (0,9) | 6,3 | 6,4 | 2 | 3 | 125 | 131 |

  Les deux courses en hausse, sur six autres graines (606 à 1111) : stock:inter 3,5 (0,7) contacts au lot J, 3,7 (0,7) au lot E,
  murs 7,0 et 5,3 ; gp:vallon 9,5 (2,0) et 8,2 (1,5), murs 4,3 et 3,0. Sur les 12 graines : stock:inter 5,8 et 6,9 contacts par
  course, gp:vallon 9,9 et 10,8, quand une même version va de 3,5 à 10 selon les six graines tirées : dans le bruit. Meilleurs tours
  identiques à 0,2 s près, ρ talent/place 0,65 et 0,68.
- `races.js --max=80` : 80 courses, 0 erreur, 0 non finie. `determinism.js` : 10 sur 10 identiques. `reprise.js` : 28 cas, 0 choc,
  0 échec. `depart.js --pairs=gp:road,gt:road` : OK, le départ anticipé est puni. `strategie.js`, `temps-forts.js` : tout passe.
- `fiches.js` : plus aucune ligne Pénalités à corriger ; restent les 12 lignes « Week-end » d'avant le lot (voir « Trouvé en
  route »).
- `anti-triche.js` (seul sur la machine) : 117 vérifications, toutes bonnes. Courses honnêtes : personne n'est disqualifié ; accélération ×2,5
  vue 21 s après en GT (avant le lot : jamais trois relevés dans la fenêtre) et 24 s après en Grand Prix ; machine lente (3 images/s)
  1,03 ; ralenti « fait main » au contre-la-montre 0,92 (seuil 0,9).
- Sur le code d'avant la compensation de la direction (le reste du lot), aussi passés : `story.js`, `tele.js`, `weekend.js`,
  `radio.js`, `ui.js --lang=en`, `save-migration.js`, `sauvegarde.js`, `project-check.js`, `tools/audit/voitures.js`.

**Trouvé en route** :
- **L'IA coupait à travers sa voisine** : sur les 20 courses, les premiers essais donnaient 14 pénalités de contact pour 38
  incidents, surtout des « changements de ligne » de côté, à 9 à 12 m/s en travers, sans dérive ni lacet. En air libre, l'IA suit la
  courbure de la ligne (lot A1) ; dans une chicane ou à l'entrée d'un virage, cette ligne traverse la piste, et la direction par la
  courbure ne corrigeait que faiblement l'écart avec la place à garder. Avec une voiture à sa hauteur, l'IA reprend maintenant la
  poursuite, qui respecte cette place : 8 pénalités de contact pour 32 incidents, et plus aucune pour changement de ligne en
  Grand Prix et en GT au Circuit routier.
- **Le coût réel d'un passage par les stands** était sous-estimé : 9,4 à 10,7 s en GT (mesuré en course), contre 7,1 s estimées avec
  la vitesse moyenne du tour. Un arrêt complet coûte 16,7 à 18,2 s, un stop-and-go 20 à 24,1 s ; la pénalité d'une règle d'arrêt
  sautée (25 s) et les pénalités non faites (30 et 40 s) restent au-dessus.
- **Un stop-and-go purgé en pleine piste** : une IA qui manquait l'entrée de la voie (une voiture à côté) s'arrêtait à la hauteur de
  sa boîte, sur la piste, y attendait ses 10 s, provoquait un drapeau jaune, et le stop-and-go était à refaire. D'où l'entrée manquée
  ci-dessus, et le garde-fou des 3 s d'attente, qui ne vaut plus que dans la voie.
- **Des voitures punies pour vitesse dans les stands sans s'y arrêter** (`gp:urbain`, graine 2) : une IA élargissait sa trajectoire dans
  la voie pendant un dépassement, à 31 m/s ; une autre, à 16,6 m/s, était poussée à 30,7 m/s par celle de derrière.
- **L'IA ne rendait pas la place** : la vitesse imposée (`capV`) n'est qu'un frein doux, et l'IA ne la vise qu'en jaune ; calée sur la
  vitesse de l'autre, elle la suivait et les deux ralentissaient ensemble. Elle vise maintenant 85 % de ce que la piste permet, et
  rend la place en 1,5 s (banc, partie C).
- **La règle de la ligne jaune sur les circuits routiers** : à Vallon, la même IA prenait trois fois 5 s en 6 tours, pour des
  dépassements à l'intérieur d'un virage où l'accotement fait partie du dégagement.
- **Échantillon trop petit** : sur 10 courses, seuls 8 incidents étaient jugés (6 punis), et le critère « pas plus de la moitié des
  contacts punis » ne voulait rien dire. Le banc court maintenant 20 courses sur 10 circuits de 9 catégories.
- **Le premier tour** : la tolérance ne valait que pendant les 15 premières secondes ; un peloton encore serré au 2e virage était jugé
  comme en course. Elle vaut maintenant tout le premier tour, pour les chocs sans gravité.
- **Une épave au bord de la piste faisait freiner à fond** (`reprise.js`, cas « bord », limite notée au lot A3) :
  - depuis le lot A4, l'IA renonce à un dépassement quand la voiture visée est à plus de 50 m ; pour une épave vue à 110 m,
    l'évitement était choisi puis abandonné à chaque image, et l'IA freinait sans s'écarter ;
  - la ligne de course, qui longeait le bord avant le virage suivant, la tirait vers l'épave pendant 0,7 s ;
  - et pour l'éviter par l'intérieur, l'IA attendait que l'épave « rejoigne sa ligne » d'ici 60 m.
  Sur les 14 cas où l'épave est sur la piste, la vitesse mini de la voiture lancée passe de 28 à 57 m/s en médiane (100 à 207 km/h)
  ; 3 cas restent vers 30 m/s (épave qui bouge encore, virage juste après). Le passage le plus serré reste à 3,8 m (3,5 m avant), et il
  n'y a toujours aucun choc.
- **Une voiture abîmée partait large dans un virage sur deux** (banc des pénalités, partie C : la voiture qui venait de purger son
  stop-and-go était détruite à 205 km/h). Une voiture d'IA, 22 % de dégâts, entrait aux stands : dans le virage avant l'entrée, volant
  en butée et sans dérive, elle ne tournait qu'à 0,34 rad/s ; elle est partie dans le gravier, côté extérieur, puis, toujours en
  procédure d'arrêt (donc sans la reprise prudente), a traversé toute la piste à 40° et 11 m/s en travers vers la voie, sous le nez
  d'une voiture lancée. Cause : après un choc, la direction « tire » d'un côté (`car.pull`, ajouté au volant dans `stepCar`), et
  l'IA ne le savait pas : elle braquait pour 91 % de la rotation possible, la voiture en obtenait 65 %. Mesuré sur 116 voitures tirées
  (banc `tools/audit/direction.js`, tableau dans « Après ») : 5,57 s hors piste par voiture et 7 voitures détruites avant, 0,27 s et
  aucune après.
  Les voitures saines en profitent aussi : elles ne heurtent plus les voitures tordues qui partaient en travers. La sortie du côté
  opposé aux stands fait maintenant renoncer à l'arrêt (plus haut).
- **La reprise prudente regardait où était la voiture qui arrive, pas où elle allait** : une voiture lancée qui revenait vers le
  bord, sa trajectoire, à 3 m/s en travers, comptait comme « loin du bord », et l'épave rentrait. Corrigé en même temps (plus haut) ;
  dans le cas de la partie C, ce n'était pas la cause (la voiture était en procédure d'arrêt), mais la même situation se présente en
  course.
- **Un passage par les stands servi comme un arrêt** (partie C, C1) : une IA en passage, retenue dans la voie à la hauteur de sa boîte
  par une voiture devant, était arrêtée plus de 3 s : le garde-fou d'attente la faisait servir, pneus et carburant compris. Le
  garde-fou ne vaut plus pendant un passage.
- **Les tours lancés des qualifications perdaient 2 % dans le trafic** (`ecarts.js`, partie C, séance de Grand Prix) : de la pole au 18e
  4,20 % (seuil 2,5 %), tours en piste 2,16 % au-dessus du tour seul (seuil 2 %), contre 1,74 % et 0,28 % au dernier commit. Banc
  relancé sur des copies : le seul fichier de l'IA du lot E suffit à la régression ; ni la règle « voiture à sa hauteur », ni la voie
  dégagée, ni le plafond dans la voie des stands n'en sont la cause, chacun retiré seul. C'était l'évitement des épaves : il valait pour
  toute voiture 8 m/s plus lente (quitter la ligne en 0,15 s, garder l'évitement au-delà de 50 m), donc pour chaque voiture en tour de
  sortie. Une première restriction (voiture à moins de 40 % de ma vitesse, ou qui se déplace en travers) ne suffisait pas : en tour
  lent, une voiture se range pour laisser passer, à 1 à 3 m/s en travers. Restreint aux voitures à moins de 40 % de sa vitesse :
  1,64 % et 0,29 % sur la copie, 1,85 % et 0,31 % au banc final, et `reprise.js` inchangé (28 cas sur 28, mêmes vitesses mini à 0,2 m/s près).
- **Le banc des fiches** (`fiches.js`) marquait « à corriger » la ligne Pénalités de 13 catégories dont le règlement réel passe
  surtout par les stands (stock-car, Indy, endurance…) : c'est le barème gradué demandé, la ligne dit maintenant « écart assumé »,
  avec la raison. Les 12 lignes « Week-end » à corriger datent de la séance de qualifications télévisée (commit `5a5f55b`, bien
  avant l'audit 8) : les références du banc n'ont pas suivi les formats de qualification par série ; à reprendre au lot I, pour que
  le banc passe sur GitHub.
- **Le ralenti « fait main » au contre-la-montre** (pause une image sur deux, sans passer par le menu) n'était qu'à moitié rattrapé
  sur une machine lente : à 4 images par seconde, 8 pas de 0,05 s par image ne couvraient pas la demi-seconde perdue (temps de jeu /
  temps réel 0,78 à 0,86 selon les lots). Maintenant 0,92 à 0,99 selon la charge de la machine (seuil 0,9).
- **L'accélération ×2,5 en GT** n'était vue qu'une fois par ligne droite au-dessus du seuil (1,43 fois la meilleure accélération
  possible, à 60-70 m/s), et la deuxième ligne droite plafonnait à 1,21 : jamais trois fois en 30 s. Les voitures honnêtes ne
  dépassent pas 1,20 sur les 66 courses honnêtes du banc. Le banc laisse maintenant tricher 2 min (130 s) pour l'accélération.
- `penal.js` a une partie B (22 cas posés à la main) et une partie C (vraie course, jusqu'à 8 min) ; `--skip=A,B,C`. Nouveau banc
  `tools/audit/direction.js` (voir plus haut).

**Limites** :
- Le dépassement sous drapeau jaune et le dépassement avant la ligne au départ lancé ne sont surveillés que pour le joueur : l'IA ne
  double pas sous drapeau jaune, sauf pour éviter un danger. Au banc, le joueur conduit par l'IA reçoit parfois 10 s : au départ lancé
  (`late:short`), ou sous neutralisation (`indy:inter`), quand l'IA double pour l'éviter une voiture lente qui roule encore à plus de
  60 % de sa vitesse (`Incidents.passCheck`, lot 7 : moins vite, c'est une épave, qu'on a le droit de doubler). C'est cette règle qui
  le regarde, lui seul.
- Les coûts des conversions (20 et 30 s) et des pénalités non faites (30 et 40 s) sont fixes, pas mesurés circuit par circuit.
- Le commissaire juge sur la physique du moment : pas de second regard. Le ralenti « REVOIR » permet au joueur de voir ce qu'il a vu.
- Le jaune local ne retient pas encore l'IA avant que la zone soit ouverte : dans 3 cas sur 14, une voiture lancée passe une épave
  vers 110 km/h.

### Lot F1 · Numéros visibles (§ 2.13)

**Avant** (`tools/audit/numeros.js`, nouveau : la voiture du joueur de chaque catégorie, en Hyper Max, détails compris, rendue
sous 17 angles ; part visible de chaque numéro sous son meilleur angle, avec la livrée de série et avec la livrée la plus chargée ;
seuil 90 %) : **18 silhouettes sur 22 à corriger**.
- **Monoplaces**, même avec la livrée de série : numéros des flancs sur les pontons, cachés par le cockpit ou enfoncés dedans ;
  numéro du dessus sur le capot moteur, derrière l'arceau :

  | Catégorie | Flancs | Dessus |
  |---|---|---|
  | Grand Prix | 37 % | 26 % |
  | Indy | 19 % | 28 % |
  | Formule Régionale | 41 et 42 % | 10 % |
  | Formule E | 35 % | 100 % |

- **Voitures fermées, avec la livrée la plus chargée** : un grand autocollant, posé sur la partie la plus bombée de la portière,
  passait devant le numéro (9 à 25 % visibles) : stock-car, camion, rétro, late model, sprint, GT, rallycross, midget, legends,
  super-modifié, drift, monster. Kart : 0 % (les deux flancs). Avec la livrée de série, ces numéros étaient visibles à 100 %.
- **Tondeuse** : le numéro du dessus était sous le siège du pilote (23 %).
- Passaient déjà : dirt (modifié), Hypercar, proto, derby. Le chevauchement de la prise d'air de l'Hypercar, vu par l'audit sur une
  capture, ne se retrouve sous aucun des 17 angles.
- Causes :
  - trois grilles de numéros à des places fixes (deux portières, le toit), réglées par carrosserie dans deux tables, dont une par
    une surcouche de `buildBodyDecals` (`js/05e-content.js`) ;
  - chaque grille à une cote fixe sur le côté : au-dessus de la tôle ou enfoncée dedans selon la forme ;
  - les numéros (décalage de profondeur −2) passaient derrière les autocollants (−3).

**Ce qui a changé** :
- **Des emplacements par carrosserie** (`js/05c-bodies.js`, `DECAL_AT` et `buildBodyDecals`, une seule fonction pour toutes ; la
  surcouche de `js/05e-content.js` est retirée) :

  | Carrosserie | Flancs | Dessus |
  |---|---|---|
  | Grand Prix, Indy | flancs du capot moteur, au-dessus des pontons (30 et 32 cm) | dessus du nez, lisible de face (32 cm) |
  | Formule Régionale | flancs du capot moteur (26 cm) | dessus du nez (28 cm) |
  | Formule E (sans capot moteur) | flancs des pontons (28 cm) | dessus du nez (30 cm) |
  | Tondeuse | flancs (62 cm) | capot, lisible de face (50 cm) |
  | Hypercar | portières (38 cm) ; les deux faces de la dérive dorsale (28 cm, voir F2) | dessus du nez (34 cm) |
  | Autres | portières | toit |

  `buildDecalGeometry(num, Q)` (`js/05-car.js`) prend la liste des emplacements ; sans liste, les trois places de la stock-car
  (`DECAL_STD`).
- **Chaque numéro est posé sur la coque** (`fitDecals`, appelée par `rebuildCar` après la construction de la caisse) :
  - pour chaque sommet de la grille (5 × 5), un rayon parallèle à l'axe de sa face (de côté pour un flanc, d'en haut pour le dessus)
    revient de l'extérieur vers la carrosserie ;
  - le sommet se pose 2 cm au-dessus de la surface la plus extérieure trouvée à moins de 50 cm (flancs) ou 35 cm (dessus) de sa place
    prévue ; les autocollants sont à 1,2-1,4 cm, sous lui ;
  - les roues ne comptent pas (un triangle dont les trois sommets sont dans la roue) ;
  - référence de la grille : la surface la plus extérieure touchée par au moins un cinquième de ses sommets. Une barre fine, un
    rétroviseur ne comptent donc pas ;
  - un sommet qui ne touche rien, qui touche plus à l'extérieur que la référence, ou plus de 8 cm en retrait (la vitre au-dessus d'une
    portière basse), prend la référence : le numéro reste d'un seul tenant, jamais enfoncé ;
  - coût : environ 1 ms par voiture au départ d'une course (moins de 1 % du chargement).
- **Les numéros devant les autocollants** : décalage de profondeur −4 pour les numéros (`decalMat`, `digitAtlas`, et les numéros
  personnalisés, `custAtlas`), contre −3 pour les autocollants (avant : −2, derrière eux).
- **Les autocollants contournent les numéros** (`js/15q-custom.js`, `STICKERS`) : un autocollant qui chevauche un numéro glisse le
  long de la caisse jusqu'à la place libre la plus proche ; s'il n'y en a pas, il rapetisse (par pas de 20 %, jusqu'à 6 cm de demi-côté)
  ; sinon il n'est pas posé. Un numéro retiré par le choix « portières seules » ou « toit seul » ne compte pas.
- `decalPos` (ce choix, dans la personnalisation) traite autant de grilles qu'il y en a : avant, il en supposait trois, et l'Hypercar
  en a maintenant cinq.
- **Les logos de sponsors** (stock-car, rétro, camion) sont posés sur la coque de la même façon (`fitDecals` sur leurs coins).

**Après** (`numeros.js`) : **TOUT PASSE, 22 silhouettes sur 22**. Chaque numéro est visible à au moins 90 % sous son meilleur angle,
avec les deux livrées, et chaque voiture a au moins deux numéros lisibles.

| Silhouette | Avant (série / chargée) | Après (série / chargée) |
|---|---|---|
| Grand Prix | flancs 37 / 37 %, dessus 26 / 25 % | 100 / 100 % partout (flancs 149 et 191 px, nez 100 px) |
| Indy | 19 / 19 %, 28 / 28 % | 100 / 100 % (134 et 209 px, 114 px) |
| Formule Régionale | 41-42 %, 10 % | 100 / 100 % (104 et 175 px, 81 px) |
| Formule E | 35 / 35 %, 100 % | 100 / 100 % (137 et 172 px, 88 px) |
| Tondeuse | flancs 90 à 94 / 89-90 %, dessus 23 % | flancs 97 et 100 %, capot 100 % |
| Kart | flancs 100 / 0 % | 100 / 94 % |
| Les 12 voitures fermées de la liste plus haut | portières 100 / 9 à 25 % | 100 / 100 % |
| Hypercar (5 numéros) | 3 numéros, 100 % | 5 numéros, 100 % (portières 258 et 277 px, nez 206 px, dérive 67 et 165 px) |

Pixels : taille du numéro sur l'image de 768 × 768, sous son meilleur angle ; le banc ne retient pas un angle où il fait moins de
60 px.

**Bancs existants** (sur F1 seul) : `garage.js` tout passe (dont « une livrée ne change pas les performances ») ; `ecurie.js` tout
passe ; `carrosserie.js` : 66 formes, toutes reliées ; `chevauchements.js --skip=B,C` tout passe ; `disciplines.js` : 22
catégories, aucune erreur ; `project-check.js` : 0 écart ; `sauvegarde.js` tout passe.

**Trouvé en route** :
- **Les vitres font partie de la caisse au moment de la pose** : en Hyper Max, elles ne passent dans leur pièce transparente
  (`splitGlass`, `js/15l-ambiance.js`) qu'après. Sur l'Hypercar et le proto, dont la portière est basse sous une bulle, la vitre
  touchait la moitié haute de la grille : d'où la règle des 8 cm de retrait.
- **Le flanc droit restait enfoncé** sur ces deux voitures, alors que le gauche était bon : le premier essai triait les surfaces dans
  le même sens des deux côtés, et prenait à droite la plus intérieure (la vitre). La référence se cherche maintenant vers l'extérieur,
  de chaque côté.
- **Un grand panneau de portière ignoré** : le premier essai écartait les triangles dont le centre tombait dans une roue ; celui d'un
  panneau qui va d'une roue à l'autre peut y tomber. Seuls les triangles dont les trois sommets sont dans la roue sont écartés.
- **Les autocollants sur les bosses** : même posé 2 cm au-dessus de la tôle, un numéro était caché par un autocollant posé sur la
  partie la plus bombée de la portière, qui sortait davantage. D'où le contournement.
- **Le numéro de la tondeuse sous le siège** : déplacé sur le capot, lisible de face.
- **Les numéros du kart trop petits pour être comptés** : à 9 m, ils faisaient moins de 60 px sous tous les angles (« jamais vus »).
  Le banc rapproche maintenant la caméra des petits véhicules.
- **Les rétros n'avaient jamais de logos** : la table des logos utilisait la clé « retro » (le nom de la discipline), alors que la
  carrosserie s'appelle « vintage ».
- `decalPos` supposait trois grilles (voir plus haut).

**Limites** :
- Les ailerons et leurs dérives ne portent pas de numéro : ce sont des pièces qui se détachent, et le numéro partirait avec elles.
- Une stock-car construite sans `rebuildCar` garde ses numéros à la place prévue, sans pose sur la coque. Cette place correspond à
  sa caisse (100 % au banc), mais ne suivrait pas un changement de forme.
- Le banc mesure la part visible d'un numéro, pas sa lisibilité à distance : un numéro de monoplace reste petit (81 à 209 px sur
  l'image de 768 × 768).

### Lot F2 · Une silhouette par catégorie (§ 2.15)

**Avant** (`tools/audit/silhouettes.js`, nouveau : chaque voiture rendue en ombre, de profil et de face, ramenée à la même longueur
et à la même largeur ; ressemblance = part commune des deux ombres ; puis les traits de chaque catégorie, mesurés en mètres) :
- Ressemblances : stock-car et rétro 0,86, late model et stock-car 0,84, drift et stock-car 0,81, GT et rétro 0,80 (au-delà de
  0,8 : « proche »).
- **7 traits sur 10 en échec** :

  | Catégorie | Trait | Avant | Seuil |
  |---|---|---|---|
  | Stock-car | toit large, vitres presque droites (largeur du toit / largeur) | 0,46 | ≥ 0,7 |
  | Rétro | long capot, malle courte (capot / malle) | 1,52 | ≥ 2 |
  | Rétro | longue (années 1970) | 5,28 m | ≥ 5,3 m |
  | Hypercar | dérive dorsale (dessus le plus bas entre la bulle et l'aileron) | 0,63 m | ≥ 0,85 m |
  | GT | toit bas | 1,09 m | ≤ 1,06 m |
  | GT | long capot (du nez au pied du pare-brise, part de la longueur) | 0,32 | ≥ 0,36 |
  | Drift | ailes élargies (débord sur la portière) | 5 cm | ≥ 10 cm |

  Passaient : stock-car toit haut (1,38 m), late model en coin (22 cm), drift à trois volumes (6 cm).
- Cause : une même recette pour toutes. Une caisse en boîte au nez abaissé, et une cabine dont seul le haut était rentré (de 18 à
  22 %) et raccourci : le bas de la cabine, droit, dépassait sous les vitres comme le bord d'un chapeau (stock-car, rétro, late
  model). L'Hypercar et la GT n'en étaient que des versions plus basses.

**Ce qui a changé** (`js/05-car.js`, `js/05c-bodies.js`, `js/05e-content.js`, `js/05g-cats2.js`) :
- **Stock-car, haute et carrée** :
  - caisse de 66 cm (avant 62), arêtes de 8 cm (avant 16), nez abaissé de 12 cm (avant 20), poupe de 3 cm (avant 10), flancs
    presque droits ;
  - cabine en pente d'un bout à l'autre : vitres rentrées de 11 % (avant 22 %), pavillon long et plat, pare-brise et lunette
    inclinés depuis la caisse ;
  - montants de pare-brise, filet de fenêtre, rails de toit, volets de toit et écope posés sur la nouvelle forme ;
  - aileron « Standard » remplacé par un becquet sur la malle, avec ses joues, comme sur les vraies stock-cars ; « Bas » et « Haut »
    restent des ailerons sur mâts.
- **GT, basse et longue** :
  - caisse de 46 cm (avant 52), toit à 1,02 m (avant 1,09) ;
  - cabine reculée de 35 cm derrière un capot de 1,7 m, pare-brise couché, lunette qui file jusqu'à la poupe ;
  - ailes qui dépassent du capot et de la malle à tous les niveaux de détail (avant : aucune au niveau Bas) ; nez plongeant ;
  - mâts d'aileron posés sur la malle (avant : 18 cm au-dessus), ouïes du capot, lame avant, ailettes, diffuseur, rétroviseurs, phares
    et feux replacés.
- **Hypercar, prototype d'endurance** :
  - nez bas entre deux ailes avant hautes, ailes arrière bombées, bulle du cockpit ;
  - capot moteur prolongé par une **dérive dorsale** jusqu'à l'aileron, qui porte deux numéros (F1) ;
  - barre de feux sur toute la largeur ; rétroviseurs posés sur les ailes ; lame avant 2 cm devant la caisse (avant : sa face
    avant affleurait celle de la caisse).
- **Rétro, formes rondes des années 1970** :
  - arrondis de 28 cm (avant 20), capot et malle bombés, hanches au-dessus des roues, bouts arrondis ;
  - toit en vinyle bombé, reculé : long capot, malle courte ; lunette fuyante ;
  - pare-chocs chromés qui s'enroulent, quatre phares ronds cerclés de chrome, calandre, becquet de malle ;
  - 5,38 m hors tout, comme la fiche (5,40 m ; avant 5,28).
- **Drift, coupé de série élargi** : caisse de série de 1,72 m (avant 1,86) à trois volumes (malle plus haute que le capot), cabine
  en pente, montant arrière couleur caisse ; **élargisseurs d'ailes noirs** en arc autour des roues (avant : des blocs droits
  couleur accent), bas de caisse.
- **Late model** : cabine en pente d'un bout à l'autre (même défaut de bord de chapeau).
- `topAt(g, x, z)` (`js/05-car.js`) : hauteur du dessus d'une géométrie en un point. Les petites pièces (ouïes, volets, phares, mâts,
  becquets) se posent sur la caisse déformée au lieu d'une hauteur fixe.
- Les numéros des nouvelles formes (`NEW_BODIES` de la GT et de la drift) et les feux de freinage (`BRAKE_POS` de la GT et de
  l'Hypercar) suivent.

Dimensions hors tout mesurées par le banc (aileron et rétroviseurs compris) :

| Catégorie | Avant | Après |
|---|---|---|
| Stock-car | 4,93 × 2,13 × 1,38 m | 4,93 × 2,13 × 1,40 m |
| Rétro | 5,28 × 2,15 × 1,35 m | 5,33 × 2,15 × 1,38 m |
| Hypercar | 4,92 × 1,97 × 1,26 m | 4,96 × 2,00 × 1,26 m |
| GT | 4,55 × 2,03 × 1,23 m | 4,79 × 2,02 × 1,23 m |
| Drift | 4,60 × 2,03 × 1,29 m | 4,60 × 2,03 × 1,28 m |

**Après** (`silhouettes.js`) : **TOUT PASSE**, les 10 traits :

| Catégorie | Trait | Avant | Après | Seuil |
|---|---|---|---|---|
| Stock-car | toit haut | 1,38 m | 1,40 m | ≥ 1,3 m |
| Stock-car | toit large (largeur du toit / largeur) | 0,46 | 0,79 | ≥ 0,7 |
| Rétro | capot / malle | 1,52 | 2,60 | ≥ 2 |
| Rétro | longueur | 5,28 m | 5,34 m | ≥ 5,3 m |
| Hypercar | dérive dorsale | 0,63 m | 0,98 m | ≥ 0,85 m |
| Late model | en coin | 22 cm | 22 cm | ≥ 15 cm |
| GT | toit bas | 1,09 m | 1,02 m | ≤ 1,06 m |
| GT | long capot | 0,32 | 0,48 | ≥ 0,36 |
| Drift | ailes élargies | 5 cm | 13 cm | ≥ 10 cm |
| Drift | trois volumes | 6 cm | 9 cm | ≥ 3 cm |

Ressemblance avec la voiture la plus proche (indicatif) :

| Catégorie | Avant | Après |
|---|---|---|
| Stock-car | rétro 0,86 | rétro 0,85 |
| Rétro | stock-car 0,86 | stock-car 0,85 |
| Late model | stock-car 0,84 | rétro 0,83 |
| Drift | stock-car 0,81 | late model 0,82 |
| GT | rétro 0,80 | Hypercar 0,77 |
| Hypercar | GT 0,73 | GT 0,77 |

La GT s'éloigne de la stock-car (0,78 → 0,69) et de la rétro (0,80 → 0,72).

**Bancs existants** :
- `fiches.js` : les six silhouettes, maquette 3D, conformes (tolérance ±8 %, hors rétroviseurs) : stock-car 4,93 × 2,09 m (0 % et
  +6,1 %), rétro 5,38 × 2,11 m (−0,4 % et +5,5 % ; avant 5,28 m, −2,2 %), Hypercar 4,98 × 2,02 m, late model 4,74 × 2,05 m (+7,9 %
  en largeur, comme avant), GT 4,80 × 2,04 m (+4,3 % et 0 %), drift 4,57 × 1,98 m. En tout 288 points conformes, 22 écarts assumés, 12
  à corriger : les 12 lignes « Week-end » d'avant l'audit 8 (lot E, « Trouvé en route »), à reprendre au lot I.
- `numeros.js` sur les nouvelles formes : tout passe (stock-car, rétro, GT, drift, late model 100 / 100 % ; Hypercar, 5 numéros à
  100 %).
- `garage.js`, `ecurie.js`, `volant.js` (vue cockpit de chaque catégorie, placée depuis l'œil du pilote) : tout passe.
  `carrosserie.js` : toutes les formes reliées. `chevauchements.js` (partie A, pièces qui se traversent, détails compris) : tout passe.
- Rendu en qualité Basse (`scratchpad/diag/ortho.js --quality=1`) : les six silhouettes vues de profil, de face et de dessus, sans
  erreur.

**Trouvé en route** :
- **Les vitres absentes des ombres** : en Hyper Max, elles sont dans une pièce transparente à part (`car.glassMesh`), que le premier
  essai du banc cachait avec les numéros. Le banc les compte maintenant.
- **La ressemblance des ombres ne sépare pas les berlines** : une fois ramenées à la même longueur, deux voitures à trois volumes se
  ressemblent à plus de 0,8, même quand on les reconnaît au premier coup d'œil. Le code d'avant passait déjà presque le seuil de
  0,8. Ce sont donc les traits de chaque catégorie, mesurés en mètres, qui décident ; la ressemblance reste affichée.
- **Le premier essai de la dérive de l'Hypercar n'était pas vu** : le banc ne regardait que les sommets, et une dérive faite d'un
  seul panneau n'en a qu'aux bouts. Il échantillonne maintenant les arêtes tous les 5 cm.
- **« Bouts arrondis » ne distinguait pas la rétro** : l'ancienne rétro passait déjà ce trait. Remplacé par le rapport capot / malle,
  qui la distingue.
- **Les cabines en bord de chapeau** (stock-car, rétro, late model) : voir « Avant ».
- **Des pièces à hauteur fixe qui flottaient** : mâts d'aileron de la GT 18 cm au-dessus de la malle, ceux de la drift 5 cm ;
  rétroviseurs de l'Hypercar dans le vide. D'où `topAt`.
- **Le pare-chocs de la rétro rentrait dans la caisse au niveau Bas** : une seule tranche en largeur, et la courbure qui l'enroule
  ramenait ses coins vers l'arrière ; la rétro mesurait 5,11 m à la fiche (−5,4 %). Il a 8 tranches à tous les niveaux : 5,38 m.

**Limites** :
- Stock-car, rétro, late model et drift restent à 0,82-0,85 de ressemblance : ce sont toutes des berlines à trois volumes. Ce qui
  les distingue (toit, capot, ailes, chromes) se mesure par les traits.
- Hypercar et proto se ressemblent à 0,82 : ce sont deux prototypes d'endurance ; la dérive et les ailes hautes les séparent.
- Les ailerons « Bas » et « Haut » de la stock-car restent sur mâts : c'est un choix du joueur.
- Les boîtes de collision et la conduite ne changent pas : seule la maquette change.

### Lot F3 · Dix types de tribunes (§ 2.12)

**Avant** (`tools/audit/tribunes.js`, nouveau : pour chaque circuit, le décor est construit avec la première catégorie qui y court ;
le banc donne le type de chaque zone de tribunes et les ajouts du lieu, vérifie l'emprise et mesure le coût ; mesures en Hyper Max
et en Moyen) :
- **Une seule forme de tribune** sur les 160 zones des 65 circuits : des marches de 1,8 × 1,15 m le long de la piste, et sous chaque
  rang une contremarche de 45 cm suivie d'un jour de 70 cm, par lequel on voyait à travers la tribune. D'un circuit à l'autre
  changeaient seulement la couleur (6 jeux) et la forme du toit (droit, courbe ou en vagues, `js/04c-scenery.js`), d'après le nom.
- Autour : pas de passerelle, ni d'écran, ni de pylône des positions, et pas de tour de chronométrage hors des trois lieux qui ont
  la leur (`js/15zzzb-lieux.js`). La terrasse vitrée du complexe des stands restait vide. La grande roue du Huit de la Foire
  était un décor immobile (`js/05e-content.js`).
- Le derby et le stade avaient les mêmes gradins droits que les autres.
- **Ovales courts** : la zone principale s'arrêtait 20 m avant chaque bout de la ligne droite, et celle des virages ne commençait
  qu'à 12 % de l'arc. Il restait donc deux trous à l'entrée des virages, là où l'on regarde.
- Coût de référence, pour les 65 circuits :

  | Niveau | Triangles de décor | En instances | Maillages | Construction |
  |---|---|---|---|---|
  | Hyper Max | 21 986 932 | 13 590 016 | 13 511 | 99,5 s |
  | Moyen | 10 914 246 | 1 267 610 | 14 231 | 73,9 s |

**Ce qui a changé** (`js/04h-tribunes.js`, nouveau ; `js/04-world.js`, `js/03-track.js`, `js/04c-scenery.js`, `js/04f-pits.js`,
`js/05e-content.js`, `js/15l-ambiance.js`, `js/15zc-decor.js`) :
- **Le genre du lieu** (`Tribunes.genre`) se lit dans le thème, la surface et le tracé. Il choisit le type de chaque zone : la
  principale (9 rangs) d'un côté, les autres (5 rangs) de l'autre. Une zone qui tourne de plus de 0,5 rad est « en virage ».

  | Genre | Circuits | Zone principale | Autres zones | Ajouts |
  |---|---|---|---|---|
  | routier | 19 | couverte | en virage ; à étages au-delà de 4 km ; sinon béton | pylône, passerelle, club |
  | campagne (thèmes campagne, forêt, montagne… ; une partie des collines) | 10 | couverte | talus | pylône, passerelle, club |
  | speedway (ovale de plus de 1,3 km) | 6 | à étages | en virage, sinon béton | pylône, écran géant |
  | ovale court (moins de 1,3 km, ou 1,2 km en terre) | 6 | fer à cheval | béton | |
  | ovale de terre long | 1 | béton | tubes | |
  | foire | 3 | tubes | béton | fête foraine |
  | rue | 5 | tubes | façades | |
  | karting | 7 | béton | talus | |
  | rallycross | 4 | tubes | talus | |
  | glace | 1 | tubes | talus enneigé | |
  | drift | 1 | tubes | béton | |
  | arène (derby, stade) | 2 | fer à cheval | fer à cheval | |

  Le club, le pylône et la passerelle demandent au moins le niveau Moyen.
- **Les huit formes de tribune** (`Tribunes.build`, appelée par `buildWorld` à la place de l'ancienne boucle des gradins) :
  1. **Couverte** : 9 rangs de 1,8 × 1,15 m, loges vitrées 2,6 m derrière le dernier rang, meneaux à partir du niveau Haut. Le toit
     du lieu (les trois formes de `04c-scenery.js`, déplacées ici) est posé 4 m au-dessus des loges, sur des piliers tous les 8
     échantillons.
  2. **Béton** : marches de 1 m de haut. Une allée tous les 8 échantillons, avec nez de marche jaunes. Parapet aux couleurs des
     partenaires, garde-corps en haut, nervures au dos et mâts d'éclairage tous les 24 échantillons.
  3. **Tubes** : planches de 1,6 × 1,0 m sur contremarches sombres, un bandeau sur le premier rang. Échafaudage apparent (poteaux,
     diagonales), bâche au dos.
  4. **En virage** : plus raide (1,6 × 1,3 m), en trois sections de couleur. Toit en facettes de trois échantillons, avec bandeau
     et fermes en ailettes ; mur du dos nervuré.
  5. **Talus** : une levée d'herbe, profonde de 0,7 × rangs × 1,8 m et haute de 0,42 × sa profondeur, avec un plateau de 4 m et une
     pente arrière ; ses bouts s'adoucissent sur trois échantillons.
     - Grillage au pied, public assis, couvertures et parasols rayés.
     - Camping-cars et tentes sur le plateau, en campagne, en rallycross et en karting.
     - Neige sur le circuit de glace.
  6. **À étages** : la moitié des rangs en bas, puis un promenoir avec ses kiosques, puis un étage de n − ⌈n/2⌉ + 2 rangs, 3,4 m
     plus haut, en surplomb. Sous-face, bandeau lumineux, toit et piliers au dos. L'écran géant (18 × 9 m) est posé sur le toit.
  7. **Fer à cheval** : sections de couleur tous les 12 échantillons, vomitoires aux rangs 3 et 4, toit continu avec bandeau,
     colonnes au dos, pylônes d'éclairage aux deux bouts.
     - Ovales courts (`js/03-track.js`) : les zones vont maintenant jusqu'à 4 m du bout de la ligne droite, puis jusqu'au milieu
       de chaque virage, pour former un vrai fer à cheval. Cela fait 6 zones au lieu de 4.
  8. **Façades** : des immeubles de 3 à 6 échantillons de large et de 2 à 5 étages (4,2 m + 3,1 m par étage).
     - Rez-de-chaussée : vitrines sous des auvents rayés.
     - Étages : fenêtres et balcons avec du public.
     - Acrotère et pignons.
  - Une tribune qui prolonge une voisine de même forme et de même hauteur n'a pas de pignon entre les deux.
- **Les ajouts du lieu** : chacun cherche une place libre ; s'il n'en trouve pas, le circuit s'en passe.
  - **Club** (`Tribunes.club`, appelé depuis `js/04f-pits.js`) : un pavillon vitré sur la terrasse de l'étage des stands. Toit en
    débord, garde-corps de verre, parasols, invités.
  - **Pylône des positions** : 19 m de haut, des deux côtés. Il affiche le tour en cours et les numéros des dix premiers, avec
    une bande à la couleur de chaque voiture ; le numéro du joueur est en jaune.
  - **Écran géant** : le nom du circuit, le tour en cours et les cinq premiers, avec leur nom. Le pylône et l'écran se redessinent au plus
    toutes les 0,5 s, et seulement quand le classement ou le tour change (`Tribunes.tick`, depuis `js/15l-ambiance.js`).
  - **Passerelle** : deux tours hors des murs, et un tablier à 7,6 m portant des panneaux et un toit. Elle se pose sur une ligne
    droite (±28 m), qui doit remplir toutes ces conditions :
    - à plus de 120 m de la ligne d'arrivée, à plus de 60 m des stands, à plus de 90 m d'un croisement ;
    - ni tunnel ni pont ;
    - à plus de 40 m des tribunes, à plus de 20 m d'un bac à graviers.
    Pas de passerelle sur les circuits à rails, ni sur ceux de thème campagne.
  - **Fête foraine** : à 40 m derrière la tribune, sur une place dont on vérifie qu'elle est libre (104 m de long, réduits à 80
    ou 60 m s'il le faut). Elle comprend :
    - une grande roue qui tourne : 13 m de rayon, 16 nacelles qui restent droites ;
    - un manège qui tourne et des stands rayés ;
    - des guirlandes à partir du niveau Haut, et une foule à partir de Très haut.
    Elle remplace la roue immobile du thème foire.
- **Emprise** :
  - Chaque forme reste dans l'enveloppe d'avant, de lat0 + 2,5 m à lat0 − rangs × 1,8 − 6 m. C'est cette enveloppe que
    vérifiaient déjà `standsClear`, le paysage, les arbres derrière les tribunes et les drapeaux.
  - Le pylône, la passerelle et la fête foraine réservent leur place (`Tribunes.reserved`, ajoutée à `GeoBuilder.zone` le temps
    du décor commun et de celui du lieu).
  - Les drapeaux suivent le vrai haut de chaque tribune (`Tribunes.edge`, `js/15zc-decor.js`).
- **Niveaux** :
  - Ultra bas : pas de tribunes, comme avant.
  - Bas : tribunes sans public, comme avant.
  - Moyen : public en aplats, pylône, passerelle et club.
  - Haut : bancs, détails, guirlandes.
  - Très haut et au-delà : foule en 3D, comme avant.

**Après** (`tribunes.js`) : **TOUT PASSE** sur les 65 circuits en Hyper Max, Haut, Moyen et Bas ; en Ultra bas (sans tribunes), sur 7 circuits.
- Catalogue : les 10 types du § 2.12 sont présents.

  | Type | Circuits |
  |---|---|
  | 1. tribune principale couverte | 29 |
  | 2. gradins en béton | 38 |
  | 3. tribune temporaire en tubes | 15 |
  | 4. tribune en virage | 8 (inter, super, tri, oldcon, giant, interc, brique, dunes) |
  | 5. talus d'herbe | 19 |
  | 6. tribune à deux étages, écran géant | 8 (les 6 speedways, pres, cretes) |
  | 7. fer à cheval | 8 (short, dirt, fnight, paper, bowl, dirt3, derbyarena, stadium) |
  | 8. façades et balcons | 5 (city, urbain, port, riviera, remparts) |
  | 9. club au-dessus des stands | 28 |
  | 10. grande roue et fête foraine | 3 (eight, dirtlong, lawn) |

  - Les 172 zones se répartissent ainsi : béton 53, couverte 29, fer à cheval 24, talus 19, en virage 17, tubes 17, étages 8,
    façades 5. Il y en avait 160 ; les 12 de plus viennent des ovales courts.
  - Ajouts : 35 pylônes, 28 clubs, 14 passerelles, 6 écrans géants, 3 fêtes foraines.
- Emprise : aucun triangle des tribunes à moins de 4 m d'un bord de piste, dans le complexe des stands (sauf le club) ou sous le
  sol, et toutes les passerelles sont à plus de 6 m.
- Coût, pour les 65 circuits :

  | Niveau | Triangles de décor | En instances | Maillages | Construction | Plus forte hausse |
  |---|---|---|---|---|---|
  | Hyper Max | 22 437 058 (+2,0 %) | 13 880 640 | 13 588 (+77) | 77,4 s | giant +20 180 (+6,4 %) |
  | Moyen | 10 910 854 (−0,03 %) | 1 270 672 | 14 320 (+89) | 67,9 s | short +11 936 (+12,7 %, fer à cheval complet) |

  - Les tribunes elles-mêmes font 1 246 084 triangles en Hyper Max et 753 098 en Moyen.
  - Le temps de construction varie de 10 à 15 % d'une mesure à l'autre sur cette machine : il n'y a pas de gain à en tirer, seulement
    l'assurance qu'il n'y a pas de perte.
  - La ligne Moyen a été mesurée avant les corrections de chevauchement (voir « Trouvé en route »), qui changent peu le total
    (environ 1 300 triangles sur 22 millions en Hyper Max) ; la ligne Hyper Max, après.
- Vues de chaque type (`--shots`), vérifiées une à une :
  - **Étages** : deux niveaux, bandeau cyan, écran sur le toit avec le nom du circuit et le classement.
  - **Façades** : immeubles, balcons, auvents rayés.
  - **Fête foraine** : grande roue et manège derrière la tribune en tubes.
  - **Passerelle** : au-dessus de la piste, y compris en relief (col).
  - **Pylône** : numéros en direct.
  - **Fer à cheval** : vomitoires et toit continu (bowl, short, derbyarena).
  - **En virage** : sections rouges et bleues, ailettes du toit.
  - **Talus** : neige sur la glace, camping-cars au karting.
  - **Club** : parasols sur la terrasse.
  - **Couverte** : foule dense sous le toit.

**Bancs existants** :
- `chevauchements.js` (65 circuits, parties B et C) : aucun défaut. Au premier passage, 4 circuits en avaient un, corrigé depuis
  (voir « Trouvé en route »). La partie A (les catégories de voitures) n'a pas été relancée : le lot ne touche pas aux voitures.
- `races.js` (40 courses, deux tours) : 0 erreur, 0 course non finie.
- `memoire.js` (20 minutes de course, indy sur inter) : mémoire bornée, +0,3 Mo de 5 à 20 minutes (seuil 3 Mo).
- `reflets.js` (13 circuits) : tout passe.
- `rendu.js`, avant et après le lot (image de course, 8 cas) :

  | Cas | Appels de dessin | Triangles dessinés | CPU par image |
  |---|---|---|---|
  | Moyen, gp sur road | 158 → 158 | 232 119 → 231 457 | 7,1 → 6,7 ms |
  | Moyen, stock sur short | 116 → 118 | 115 463 → 123 882 | 4,7 → 5,6 ms |
  | Moyen, indy sur inter | 117 → 118 | 188 095 → 189 019 | 4,3 → 5,0 ms |
  | Moyen, kart sur kart1 | 114 → 114 | 102 312 → 102 272 | 5,5 → 5,8 ms |
  | Hyper Max, gp sur road | 452 → 455 | 2 048 734 → 2 076 864 | 10,0 → 10,0 ms |
  | Hyper Max, stock sur short | 372 → 368 | 1 083 718 → 1 253 005 | 10,5 → 9,2 ms |
  | Hyper Max, indy sur inter | 440 → 443 | 1 734 020 → 1 822 907 | 8,3 → 9,1 ms |
  | Hyper Max, kart sur kart1 | 329 → 329 | 995 192 → 1 002 731 | 9,1 → 8,7 ms |

  Le temps CPU varie de près d'une milliseconde d'une mesure à l'autre. Le short track en Hyper Max est le cas qui prend le plus :
  +15,6 % de triangles dessinés, pour un fer à cheval complet au lieu de deux tribunes séparées.

**Trouvé en route** :
- **Des surfaces superposées, qui clignotent à l'écran**, sur 4 circuits. Trois existaient avant le lot :
  - `city` : à l'intérieur des virages, les blocs de béton étaient plus longs que leur écart et se rentraient dedans, deux couleurs
    l'une sur l'autre. Chaque bloc prend maintenant la longueur qui sépare ses voisins ;
  - `kart2` et `kart3` : deux camions d'équipe au même endroit. Il y a maintenant au moins 7,2 m entre deux camions ;
  - `kart3` : une bande de pelouse à 1 mm sous le talus d'une autre portion de la piste. Elle n'est plus posée quand elle est cachée ;
  - `remparts`, celui-là apporté par ce lot : le garde-corps des balcons, à 5 mm du bord de la dalle. Il est maintenant décalé de 2 cm.
- **Le banc exigeait un club en qualité Bas**, où l'étage vitré des stands n'existe pas (avant ce lot non plus) : il le demande
  maintenant à partir de Moyen.
- **Le jour sous chaque rang** : voir « Avant ». Toutes les contremarches montent maintenant jusqu'au rang suivant.
- **Les trous des ovales courts** à l'entrée des virages : voir « Avant ».
- **Le § 2.12 demande le fer à cheval aussi pour le derby et les arènes**. Le premier essai leur donnait des tubes (derby) et du
  béton (stade) ; c'est corrigé.
- **Les captures du banc montraient la caméra et l'interface du jeu** : `page.screenshot` prend la dernière image dessinée par le
  jeu. Le banc dessine maintenant sa propre vue, puis lit le canevas dans le même appel.
- **Dans les virages relevés, la vue du banc passait sous le dévers** : elle tient compte maintenant de la hauteur de la piste
  (`Track.heightAt`).

**Limites** :
- La passerelle n'a sa place que sur 14 des 29 circuits routiers et de campagne. Les autres n'ont pas de ligne droite libre loin
  des stands, des tribunes et des graviers, ont des rails (pas de place pour les tours) ou sont de thème campagne.
- Les façades s'ajoutent aux immeubles des thèmes urbains, dans l'enveloppe des tribunes. Elles ne les remplacent pas.
- Au niveau Bas, les tribunes restent sans public, comme avant. La foule en 3D reste réservée aux niveaux Très haut et au-delà.
- Les tribunes sont derrière les murs : elles ne changent ni la conduite ni les collisions.

### Lot G · Pilote-patron, coéquipier et éditeur d'écuries (§ 2.10 et 2.11)

**Avant** :
- On pouvait seulement signer dans une écurie. Pas d'écurie à soi, pas de coéquipier choisi, pas de budget d'équipe.
- Les noms et les couleurs des écuries étaient écrits dans le code : impossible de les changer.
- En course rapide, on courait toujours seul, sans écurie ni coéquipier.
- **Les gains de course étaient faux depuis le lot J** : l'économie de la catégorie était comptée deux fois (une fois dans
  `Diff.pay`, une fois dans `ecoK`). Une course de karting payait environ 4 fois trop peu, un Grand Prix environ 2,2 fois trop. La
  prime de dépassement affichée en piste n'était pas non plus celle qui était payée.

**Ce qui a changé** (`js/13l-ecuries.js`, `js/13m-patron.js`, `js/15zzzd-ecurie.js`, nouveaux ; `js/15-game.js`, `js/13b-meta.js`,
`js/13k-intersaison.js`, `js/15i-quick.js`, `js/15zzzc-intersaison.js` et les écrans de carrière) :
- **Le pilote-patron (formule B)**. Tu restes au volant de la voiture n° 1 et tu diriges l'écurie.
  - *Fonder* à la création d'une carrière (nom, deux couleurs, concept de voiture) : l'écurie prend la place de la plus petite du
    plateau. *Racheter* une des trois plus petites à l'intersaison, avec l'argent gagné comme pilote. *Vendre* après une saison
    complète : on y reste comme pilote sous contrat.
  - *Coéquipier* : la liste donne le talent, le salaire et l'envie de venir. Son moral suit les résultats et les consignes (course
    libre, priorité à toi, au mieux classé).
  - *Argent* : sponsor principal, un à trois partenaires (selon la réputation) avec chacun sa condition, prime des constructeurs,
    gains de la deuxième voiture ; en face, frais de course, réparations, salaires, personnel, R&D, usine. L'écran du budget dit à
    quelle place finir pour que la saison s'équilibre.
  - *Montée de catégorie* : proposée après une bonne saison, avec un droit d'entrée ; refusée si la caisse ne suffit pas.
- **Une unité commune** : W, la prime moyenne d'une victoire de la saison. Tous les prix et salaires en sont des fractions
  (`PATRON_K`) : le budget garde le même équilibre en karting et en Grand Prix, en courses courtes et longues.
- **La force de l'écurie** tend chaque saison vers ce que valent l'usine (40 %), le personnel (16 %) et le budget de R&D, à raison de
  65 % du chemin.
- **Les deux voitures sortent du même atelier** (`Game.bossCars`) : pour la pointe, l'adhérence, la reprise et le freinage, la moins
  bonne rattrape les deux tiers de son retard sur l'autre. Ton garage aide donc le coéquipier, et l'usine aide ta voiture quand ton
  garage est en retard.
- **L'éditeur d'écuries** : renommer les onze écuries et leurs pilotes, changer leurs deux couleurs, sur son appareil, pour toutes les
  carrières. Les réglages se partagent par code, comme les livrées ; un code invalide est refusé. Chaque écurie a maintenant une
  histoire. Le jeu ne distribue aucune marque.
- **Course rapide** : une section « Ton écurie » choisit l'écurie, puis la voiture n° 1 ou n° 2. Le coéquipier est toujours au départ,
  dans la même livrée. Le patron peut ainsi courir une épreuve au volant de sa deuxième voiture.
- **Gains de course** : l'économie de la catégorie n'est comptée qu'une fois, et la prime de dépassement affichée est celle qui est payée.
- **Comptes de la saison** : ouverts dès le premier mouvement (430 € manquaient en GT), avec une ligne « Autres rentrées » ou « Autres
  dépenses » pour ce qui n'entre dans aucune case. Le solde affiché tombe juste.

**Après** (`tools/audit/patron.js`, nouveau : cinq saisons, sept en GT pour le pilote fort ; quatre profils de pilote-patron ; caisse en W) :

| Profil | Catégorie | Caisse, départ puis fin de chaque saison | Plus bas | Constructeurs | Rang de force |
|---|---|---|---|---|---|
| fort | gp | 3,5 · 7,4 · 6,3 · 8,4 · 10,7 · 10,3 | 1,8 | 3 3 3 2 2 | 11 10 7 7 4 |
| fort | gt | 3,5 · 6,6 · 7,1 · 7,5 · 6,8 · 7,4 · 14,5 · 17,3 | 2,5 | 3 3 3 3 3 2 2 | 11 8 7 5 6 2 2 |
| fort | stock | 3,5 · 7,6 · 6,5 · 9,5 · 6,7 · 12,6 | 2,4 | 4 4 4 3 1 | 11 10 10 6 4 |
| fort | kart | 3,5 · 7,0 · 6,0 · 6,3 · 7,9 · 9,5 | 2,3 | 2 2 2 2 2 | 11 7 3 3 3 |
| moyen | gp | 3,5 · 3,6 · 3,3 · 5,3 · 5,7 · 4,8 | 1,7 | 4 3 1 2 3 | 11 11 10 8 8 |
| moyen | gt | 3,5 · 2,5 · 3,2 · 3,5 · 3,2 · 4,2 | 1,7 | 6 5 4 6 3 | 11 11 11 11 11 |
| moyen | stock | 3,5 · 3,6 · 3,2 · 4,2 · 4,4 · 3,8 | 1,5 | 5 5 2 5 5 | 11 11 11 11 11 |
| moyen | kart | 3,5 · 4,9 · 4,5 · 4,5 · 5,1 · 3,9 | 2,1 | 2 2 2 3 3 | 11 11 11 9 6 |
| faible | gp, gt, stock, kart | entre 2,6 et 5,2 en fin de saison | 1,4 | 1 à 6 | 9 à 11 |
| dépensier | gp, gt, stock, kart | entre 1,5 et 4,1 en fin de saison | 0,04 | 1 à 5 | 4 à 11 |

- Aucune saison finie endettée, aucun profil bloqué, même celui qui dépense tout.
- Sans garage, la voiture du patron n'a jamais plus de 0,35 % d'avance sur la meilleure IA (seuil 2 %).
- Les deux voitures de l'écurie sont à 2,9 % au plus l'une de l'autre (seuil 3,5 % ; jusqu'à 6,4 % avant la règle de l'atelier, relevés par le banc d'alors).
- `tools/audit/patron-ui.js` (nouveau, 28 critères) : création, achats au prix affiché, éditeur et code de partage, deuxième voiture,
  course rapide n° 1 et n° 2, saison complète, cinq écrans de l'intersaison, vente, rachat, montée refusée puis acceptée, écran de
  téléphone de 390 px, anglais : tout passe.

**Bancs existants** :
- `intersaison.js` (critères du lot J, après la correction des gains) : tout passe. L'argent a encore un usage après six saisons.
- `recit.js`, `story.js` (trois fins), `weekend.js` (22 catégories), `pilote.js`, `ecurie.js`, `developpement.js`, `garage.js`,
  `achats.js`, `sauvegarde.js`, `nav.js`, `ui.js --lang=en` (274 clics, aucune erreur), `equilibre.js`, `determinism.js`,
  `concepts.js`, `ecuries.js`, `numeros.js`, `carrosserie.js`, `project-check.js` : tout passe.
- `save-migration.js` : tout passe, une fois les champs neufs du lot déclarés (écuries renommées, écurie de la course rapide, patron).
- `races.js` (40 courses) : 0 erreur, toutes finies. `anti-triche.js` : tout passe (tricheries vues, aucun pilote honnête touché).
- `contexte.js` : l'image revient identique. Le banc échouait par moments, avant comme après le lot : il remplace `Game.update` un
  instant, et l'anti-triche le voyait. Il ignore maintenant ce message, et lui seul.

**Trouvé en route** :
- **Fonder puis revendre rapportait de l'argent** : la caisse de départ et la valeur de l'écurie. D'où la saison complète exigée.
- **Écran des résultats en portrait** (défaut ancien) : les noms des pilotes disparaissaient et le bouton CONTINUER sortait de l'écran.
- **Deux voitures d'une même écurie avec deux accents différents** quand les deux couleurs étaient trop proches : une seule règle,
  `Ecuries.pair`. Les noms aux couleurs sombres sont éclaircis à l'écran (`Ecuries.uiCol`).
- **L'adhérence change d'une place de grille à l'autre** (jusqu'à 2 %) : les bancs qui comparent deux voitures le font maintenant au
  même endroit de la piste.
- **Bancs plus rapides** : `intersaison.js` et `ui.js` jouent plusieurs pages à la fois (`--par`). `intersaison.js` passe de plus de
  10 minutes à 2 min 20 : il construisait le décor complet de chaque course.

**Limites** :
- Un pilote moyen peut voir son coéquipier gagner presque toutes les courses en Grand Prix : il profite du garage du joueur, dans une
  division qui ne progresse pas. C'est voulu, et cela paie l'écurie ; la consigne « priorité à toi » existe pour le reste.
- Le nouveau règlement d'une génération rebat la hiérarchie : une écurie montée 5e peut repasser 6e avant de remonter (GT, saison 5).
- Les pilotes renommés le sont en course rapide et dans les nouvelles carrières ; une carrière commencée garde les siens.

### Lot H · Le son, les vibreurs et la boîte (lot 14)

**Avant** (mesuré par `tools/audit/son.js` sur le code du lot G) :
- **Un seul moteur pour 22 silhouettes** : trois oscillateurs, réglés plus ou moins haut. Six paires de catégories étaient presque
  indiscernables (moins de 4 dB d'écart de timbre ; rétro et derby : 0,5 dB). Le Grand Prix était 6,7 dB plus fort que le camion monstre.
  Une couche « gargouillis de V8 » s'ajoutait à toutes les catégories, l'électrique comprise.
- **Les pneus se taisaient jusqu'à 12° de dérive** : rien à 2, 4 ou 7°, donc rien pour prévenir. Le même bruit sur le sec, le mouillé et la
  terre ; herbe, gravier, bas-côté, crevaison : silence.
- **Le DRS était muet**, ouverture comme fermeture.
- **Une seule voiture adverse audible**, la plus proche, et **placée du mauvais côté** : ce qui doublait par la gauche sortait à droite.
- **Replays muets.** Caméra de télévision : le moteur au même volume, que la voiture soit à 5 ou à 100 m.
- Aucun limiteur en sortie ; le même murmure de foule partout, même loin des tribunes.
- Trouvé en cherchant à faire sonner les vibreurs : **il n'y en avait pas**. Le bord des circuits routiers était un ruban gris.
- Trouvé en écoutant les montées en régime : **toutes les catégories avaient quatre rapports**, du kart à prise directe au Grand Prix.

**Ce qui a changé** (`js/14c-moteurs.js`, nouveau ; `js/14-sound.js`, `js/14b-audio2.js`, `js/05b-mech.js`, `js/03-track.js`,
`js/04-world.js`, `js/15-game.js`) ; toujours 100 % procédural, aucun fichier audio :
- **Un vrai moteur par catégorie.** Le timbre vient de l'ordre d'allumage : V8 à vilebrequin croisé (stock-car, camions, modifieds,
  rétro, sprint, derby, monstre), V8 à plat (GT), V12 (hypercars), V6 turbo hybride (Grand Prix, endurance), V6 biturbo (monoplaces
  d'ovale), quatre-cylindres (formule régionale, rallycross, midget, legends), six en ligne turbo (drift), 2 temps (kart), tondeuse,
  électrique. Ralenti et zone rouge réalistes, résonances d'échappement fixes, son qui s'ouvre avec les gaz.
  - Turbo qui monte avec retard et souffle au lever de pied, anti-retard du rallycross, turbo du drift qui bafouille, compresseur du camion
    monstre, sifflement de la machine électrique des hybrides.
  - Coupure à chaque montée de rapport, coup de gaz à chaque descente, rupteur en manuel, limiteur des stands, ratés d'un moteur abîmé,
    moteur qui s'éteint en panne. Sur la grille, l'accélérateur fait monter le régime.
  - Les variantes « Grave » et « Rageur » restent ; au garage, toucher une variante la fait écouter.
- **Des pneus qui préviennent.** La gomme chante à la limite d'adhérence (dès 84 % de la charge), crisse de plus en plus avec la dérive,
  puis hurle. Une voix par catégorie. Mouillé, terre, herbe, gravier (avec les cailloux), vibreur, crevaison, frottement contre le mur,
  patinage au départ : chacun a son bruit.
- **DRS** : vérin et butée à l'ouverture et à la fermeture, souffle de l'air tant que l'aileron est ouvert.
- **Quatre adversaires** avec leur propre moteur, leur place (du bon côté), leur effet Doppler et l'air qui étouffe les aigus au loin.
- **Le lieu** : les murs proches renvoient le son, les tunnels résonnent, la foule s'entend devant les tribunes (selon leur taille), avec
  quelques cornes ; turbulences dans l'aspiration ; vue cockpit étouffée.
- **Replays, ralentis et caméra de télévision** : on entend la course depuis la caméra. Au ralenti, le son descend.
- **Limiteur** en sortie : vingt voitures, un choc et la foule ne saturent pas.
- **Vibreurs** sur 43 circuits (les circuits routiers et les kartodromes), à la corde, en entrée des virages serrés et en sortie, aux couleurs du
  circuit. On les voit, on les entend, on les sent dans la manette. L'adhérence n'a pas changé.
- **Boîte de chaque catégorie** : Grand Prix 8 rapports ; endurance et hypercars 7 ; GT, monoplaces et rallycross 6 ; stock-car et legends 5 ;
  camions, late models, rétro et drift 4 ; kart, sprint, midget, électrique et tondeuse en prise directe. En automatique, les performances sont
  les mêmes. En manuel, la coupure par passage est réglée pour que la montée complète coûte au plus 0,45 s, comme avant.

**Après** (`node tools/audit/son.js`, 50 s) :

| Mesure | Avant | Après |
|---|---|---|
| Plus petit écart de timbre entre deux catégories | 0,5 dB | 5 dB |
| Écart de volume entre moteurs (hors électrique et tondeuse) | 6,7 dB | 1,3 dB |
| Crissement à 2 · 4 · 7 · 12° de dérive (dBA) | rien · rien · rien · -54 | -50 · -41 · -36 · -33 |
| Sec et terre, sec et mouillé : écart de timbre | 0 et 0,5 dB | 6 et 15 dB |
| DRS : ouverture, aileron ouvert, fermeture | muet | +18, +18 et +12 dB |
| Voiture qui double par la gauche | à droite | à gauche (18 dB d'écart entre les deux côtés) |
| Baisse de la note quand elle passe (20 m/s d'écart) | masquée par le moteur du joueur | 1,8 demi-ton (2,0 en théorie) |
| Coût | 2,3 % d'un cœur | 5,7 % d'un cœur |

**Bancs existants** : `races.js` (40 courses, 0 erreur) ; `determinism.js` (10 identiques) ; `chevauchements.js` (partie B, 15 circuits à
vibreurs : aucune surface superposée) ; `secteurs-drs.js`, `temps-forts.js`, `tele.js`, `mfd.js`, `volant.js`, `garage.js`, `nav.js`,
`story.js`, `pilote.js` et `disciplines.js` (22) passent ; `memoire.js` : mémoire bornée sur une heure de course ; `contexte.js` : passe ;
`ui.js --lang=en` : 0 erreur ; `anti-triche.js` : parties A à D, toutes bonnes.

**Trouvé en route** :
- `contexte.js` échouait une fois sur dix environ : il suspendait `Game.update`, et l'arbitre anti-triche remettait parfois la fonction en
  place, d'où une image de décalage. Il garde maintenant le jeu en pause jusqu'à l'évènement de perte. L'exception ajoutée au lot G
  pour ce message est retirée.
- `KartSound` et sa surcouche de `Sound.update` ont disparu : le 2 temps est un moteur comme les autres.

**Limites** :
- Les sons ont été vérifiés par la mesure (spectres, niveaux, notes), pas à l'oreille : les volumes relatifs peuvent demander une
  retouche. Tout est dans deux tableaux, `MOTEURS` et `CRISSE`.
- Les IA n'empruntent pas les vibreurs ; elles gardent leurs couloirs.
- Dans un replay, l'état du DRS, les crevaisons et les frottements ne sont pas enregistrés : on ne les entend pas.
- Les bancs d'économie (`patron.js`, `intersaison.js`) n'ont pas été relancés : rien de ce
  lot ne touche à l'argent ni à l'IA.

### Lot I · Les bancs sur GitHub, à chaque envoi

**Avant** :
- Une cinquantaine de bancs, tous lancés à la main, un par un. Rien ne vérifiait un envoi ni une fusion.
- C'est ce qui a permis la panne de la demande de fusion n° 38 (lots 12, 13 et 14) : le jeu ne s'ouvrait plus, et rien ne l'a signalé.
- `fiches.js` marquait 12 lignes « à corriger » : ses références n'avaient pas suivi les formats de qualification par série.

**Ce qui a changé** (aucune dépendance ajoutée au jeu) :
- **`tools/harness/statique.js`** : le jeu peut-il s'ouvrir ? Sans navigateur, en moins d'une seconde : syntaxe de chaque script et outil,
  marques de fusion oubliées, noms déclarés deux fois dans la portée commune, scripts que la page ou le service worker oublie, fichiers
  absents, version du cache. Essayé sur la fusion n° 38 : **32 défauts, dont les 26 scripts qui n'étaient plus chargés par la page**.
- **`tools/harness/tout.js`** : tous les bancs qui rendent un verdict, en neuf groupes (base, course, spectacle, catégories, affichage, carrière,
  QG, image, en ligne), avec temps limite, journal, captures et bilan. La même commande sert sur ta machine et sur GitHub.
- **`.github/workflows/bancs.yml`** : à chaque envoi, la vérification statique d'abord (si elle échoue, le reste ne part pas), puis un groupe par machine. Chaque
  lundi, et à la demande, les bancs longs en plus (une heure de course, 120 courses, toutes les tricheries, les sept niveaux
  graphiques). Le bilan s'affiche en bas de l'exécution, les captures et les journaux sont gardés 14 jours.
- **Un banc relancé se voit** : un échec est rejoué une fois ; s'il passe alors, le bilan écrit « au 2e essai ».
- **Ce qui n'est pas jugé se voit aussi** : les gels d'image (`podium.js`), le coût du son (`son.js`) et le temps réel (`synchro.js`,
  `anti-triche.js`) ne veulent rien dire sur une machine trop lente ; le bilan écrit alors « NON JUGÉ » avec la mesure. Ils sont jugés ici.
- **Un chargement de page bloqué se voit** : `lib.js` note ce qui manquait (requêtes en attente, état de la page), recommence une fois dans une page
  neuve et l'écrit au bilan (« CHARGEMENT RELANCÉ »).
- **Les bancs ne parlent plus au vrai serveur en ligne** : toute page de banc s'ouvre sur le faux serveur (`?online=local`), sauf demande
  contraire. Avant, un banc qui ouvrait le menu Multijoueur se connectait au serveur des joueurs.
- `OVALIA_LENT=4` rejoue n'importe quel banc avec un processeur quatre fois plus lent : c'est ce que voit GitHub, sans attendre GitHub.

**Après** : sur GitHub (version d9cd176, 22 déc. 2026), les neuf groupes passent, 50 bancs sur 50 du premier coup, en 45 min. Les mesures de vitesse n'y
sont pas jugées (machine sans carte graphique, 1,5 image/s en ligne) : temps réel en ligne, contre-la-montre et ralenti fait main, gels d'image, coût du son. Elles passent
ici. Les dix bancs longs passent ici aussi (120 courses finies sans erreur, mémoire, sept niveaux graphiques…) ; six d'entre eux ont été joués avant les
dernières corrections de ce lot, et le lancement du lundi les rejouera. Les quatre lancements précédents ont servi à trouver ce qui dépendait de la vitesse de la machine (attentes fixes, chargements) et
quatre vrais défauts du jeu, ci-dessous.

**Trouvé en route** :
- **L'arrivée bloquée derrière le flashback** (une fois sur deux au derby du banc `podium.js`) : quand la voiture du joueur est détruite, le flashback est proposé
  avant l'abandon. Il s'ouvrait au milieu du pas de course ; si la course se terminait dans ce même pas (derby, temps limite), la
  célébration et les résultats attendaient derrière l'écran « Voiture hors course », et au derby,
  « Abandonner » affichait **« VICTOIRE ! 1er sur 18 »** au joueur dont la voiture venait d'être détruite. Il s'ouvre maintenant au début du pas suivant, et seulement si la course continue. Banc `flashback.js` (abandonner, reprendre, temps
  limite, derby) : 4 échecs sur la version d'avant, 0 maintenant.
- **La liste d'amis ne bougeait pas** pendant qu'on la regardait : un ami qui se connectait restait « hors ligne » jusqu'à ce qu'on
  rouvre l'écran. Elle se relit maintenant à chaque nouvelle du serveur (une fois par minute).
- **Bureau de carrière sur petit téléphone** (vu parce que la police de GitHub est un peu plus large) : à 667 × 375 et 740 × 360, deux étiquettes se
  chevauchaient en permanence et d'autres sautaient d'une place à l'autre avec le balancement de la caméra (107 et 184 sauts en 36 s). Chaque
  étiquette prend maintenant la place libre la plus proche de son objet et la garde ; elle ne couvre plus la carte « Prochaine course ».
  0 chevauchement et 0 saut sur six tailles d'écran ; le banc `bureau.js` balaie désormais tout un balancement.
- **Premier lancement figé sur un appareil lent** : le test de performance qui choisit le niveau graphique dessinait 14 images au niveau Haut
  dans tous les cas, page figée (7 s ici, sans carte graphique). Il s'arrête maintenant après deux images de suite à plus de 150 ms : la réponse
  (« Bas », au-delà de 45 ms) est déjà sûre, et le test prend 2,6 s ici. Une seule image lente ne change pas le verdict : contrôlé dans
  `reglages.js` sur cinq cas simulés.
- `ecuries.js` laissait la page française ouverte : son QG se dessinait encore pendant le chargement de la page anglaise, qui dépassait 90 s sur
  GitHub à chaque essai. Aucun autre banc n'a cet oubli.
- `secteurs-drs.js` échouait parfois au push-to-pass : la course est tirée au hasard, et la voiture du joueur avait abandonné avant le contrôle.
- `fiches.js` : 0 à corriger, 294 points conformes, 28 écarts assumés avec leur raison (par exemple, le Q1 · Q2 · Q3 en karting, là où la
  vraie série chronomètre par groupes).
- `weekend.js` cherchait les boutons « Simuler » sur le mauvais onglet du QG (il s'ouvre sur le bureau en 3D depuis les finitions 7) et
  l'écrivait sans échouer. Il va sur le bon onglet, et l'absence d'un bouton est un échec.
- `synchro.js` et `anti-triche.js` jugent le temps réel : ils mesurent d'abord les images par seconde et ne jugent que ce que la machine
  permet (en ligne, le jeu rattrape 0,25 s par image : sous 5 images/s, aucune machine ne peut suivre).
- `son.js` pouvait boucler sans fin sur une machine lente (il attendait le feu vert sans laisser l'écran de chargement se fermer). Chaque partie dit
  maintenant quand elle finit, et s'arrête après 5 min.
- `en-ligne.js`, `nav.js`, `patron-ui.js`, `contexte.js` et `son.js` dépendaient de la vitesse de la machine (attentes fixes). Ils attendent
  maintenant l'état voulu, ou un nombre d'images du jeu.
- `recit.js` et `patron.js` partagent l'estimation des tours en solo (`lib.js`, `estimeSolo`) : le premier passe de plus de 10 min à 5 min 36 s.
- `patron.js` : le profil fort joue sept saisons en GT par défaut, comme dans le lot G (il y part deux divisions plus bas).

**Limites** :
- Les machines de GitHub sont deux à trois fois plus lentes que l'environnement de développement et dessinent sans carte graphique : les
  bancs y vérifient des états, des comptes et des images, jamais une fluidité.
- Le lancement du lundi et le lancement à la demande n'existent qu'une fois le fichier sur la branche principale.
- GitHub signale un échec, il n'empêche pas la fusion. Pour la bloquer : Settings › Branches › règle sur `main`, « Require status checks ».

## Annexe : relancer les mesures

```
node tools/harness/ai-bench.js --pairs=gp:road,gp:vallon,indy:inter --levels=50,100 --skip=det
node tools/audit/ia-trace.js --pairs=gp:road,gp:vallon,gp:city,gt:road --level=100
node tools/audit/pneus.js --pair=gp:road --laps=10 --phys=0,1
node tools/audit/glisse.js --discs=gp:road,indy:inter,fe:city,gt:road,stock:inter,kart:kart1 --v=22,40,65 --esp=0,1,2
node tools/audit/virages.js --disc=gp --v=1
node tools/audit/raccords.js
node tools/audit/elargir.js --disc=gp
node tools/harness/secteurs-drs.js --out=/tmp/secteurs
node tools/harness/races.js --disc=gp --laps=4 --max=40 --out=/tmp/courses.json
node tools/audit/tours-ref.js --races=/tmp/courses.json --laps=4
node tools/audit/penal.js
node tools/audit/direction.js
node tools/audit/voitures.js --pairs=gp:road,stock:inter,gt:road,indy:inter
node tools/audit/intersaison.js --cats=gp,stock,gt,kart --seasons=6
node tools/audit/depart.js --pairs=gp:road,gt:road --slot=1
node tools/audit/concepts.js --drive=gp:cypres,gp:dunes,gt:roval,kart:kart5
node tools/harness/disciplines.js --out=/tmp/disc --level=4 --sec=6
node tools/audit/ecuries.js --out=/tmp/ecuries
node tools/audit/reprise.js
node tools/audit/ecarts.js
node tools/audit/numeros.js
node tools/audit/silhouettes.js
node tools/audit/tribunes.js [--quality=7] [--tracks=…] [--shots=dossier]   # tribunes : 10 types, emprise, coût (lot F3)
node tools/audit/patron.js   # économie du pilote-patron (lot G)
node tools/audit/patron-ui.js   # écrans du pilote-patron et éditeur d'écuries (lot G)
node tools/audit/son.js [--parts=A,B,C,D,E,F] [--wav=dossier]   # moteurs, pneus, DRS, adversaires, boîte, replay (lot H) ; --wav : fichiers à écouter
node tools/harness/statique.js   # le jeu peut-il s'ouvrir ? (lot I)
node tools/harness/tout.js [--groupes=base,course] [--bancs=nav,son] [--long] [--liste]   # tous les bancs, par groupes (lot I)
```
