# NASDES — analyse de la sensation joueur, rééquilibrage et mode Carrière

> **Ce que ce document est — et n'est pas.** Aucun humain n'a joué à cette version. Le public visé ci-dessous est une **hypothèse** (connaissance générale du genre « course arcade dans le navigateur »). Les chiffres viennent de **pilotes simulés** qui conduisent avec les vraies entrées du jeu (touches clavier, évènements tactiles) : ils mesurent la *contrôlabilité* du jeu, pas le plaisir. À valider avec de vrais joueurs (protocole en fin de document).

## 1. Contexte et public (hypothèses)

| Facteur | Hypothèse | Conséquence de conception |
|---|---|---|
| Plateforme | Navigateur, ouvert depuis un lien, sans installation ; une part importante sur **téléphone** | Démarrage immédiat, commandes tactiles réglables, 60 fps adaptatifs, aucune inscription |
| Session | 5 à 15 minutes, souvent entre deux occupations | Course de 4 à 7 min, progression sauvegardée à chaque course, reprise exacte (manche en cours, bilan de saison) |
| Âge et profil | Surtout 13–35 ans, joueurs occasionnels à moyens ; une minorité de fans de course plus âgés, au clavier | Trois profils de départ (Débutant / Confirmé / Expert) qui règlent aides, difficulté et gains |
| Envies | Sensation de vitesse, accidents spectaculaires, dépassements serrés, **progression visible**, « encore une course » | Contrats de sponsors, rival, championnat, montée de division, garage |
| Premier contact | Se joue dans les 30–60 premières secondes : « la voiture répond-elle ? » | Aides + conseils à l'écran + début de course protégé + calibrage guidé à la création de la carrière |
| Oval = « tourner à gauche » | Le genre peut sembler monotone | La variété vient du peloton (sillage, blocages, accidents), des conditions de piste et de la carrière |

## 2. Ce que la mesure montre

**Méthode.** Un pilote simulé (retard de réaction, bruit, logique de gaz propres à chaque niveau) commande la voiture par les touches du clavier ou des évènements tactiles sur le volant et les pédales. Même physique, même piste, 4 graines. « Solo » = sans autres voitures, pour isoler le pilotage de la circulation.

| Pilote simulé (solo, 10 tours) | Abandons | Dégâts | Chocs murs | Tour moyen |
|---|---|---|---|---|
| Bon pilote, **volant tactile analogique**, sans aide | 0/4 | 0 % | 0 | 34,7 s |
| Même pilote, **clavier** (touches tout-ou-rien), sans aide | **4/4** | 100 % | 30 | 51,8 s |
| Même pilote, clavier, **aide légère** | 0/4 | 0 % | 0 | 37,4 s |
| Même pilote, clavier, **aide forte** | 0/4 | 0 % | 0 | 35,2 s |
| « Gaz seul » (jamais de volant ni de frein), sans aide | 0/3 | ≈ 100 % (voiture à moitié détruite) | 4 | 74 s |
| « Gaz seul », aide légère | 3/3 | 100 % | 13 | — |
| « Gaz seul », **aide forte** | 0/3 | 0 % | 0 | 34,8 s |

Lecture :
1. **La précision de la direction est le point dur.** À 240 km/h, un braquage plein vaut ≈ la capacité d'adhérence du virage ; une direction à deux états (touches) n'a aucune résolution. Un conducteur compétent mais numérique abandonne à tous les coups ; un conducteur analogique non. Les aides remplacent cette résolution sans supprimer la conduite : elles gardent le couloir quand on lâche la direction et coupent le gaz quand on va trop vite pour le virage.
2. **Un joueur qui ne fait que tenir la pédale de gaz** ne peut pas finir sans aide ; avec l'aide forte, en circulation, il termine 12e–18e, sans abandon (0/6), dégâts ≈ 3 %. C'est le plancher voulu : finir sans effort, mais pas gagner. Les marges de l'aide forte ont été resserrées pour cela (vitesse en virage à 95 % de la limite ; avec 98,5 % ce même joueur finissait 8e, 6e, 21e et 9e sur quatre courses).
3. **Limites de ces mesures** : mes pilotes simulés n'imitent pas les joueurs débutants en circulation (ils se touchent beaucoup plus qu'un humain prudent) ; je n'ai donc **aucune mesure fiable du taux de réussite d'un vrai débutant en peloton**. La mesure en solo est robuste, la mesure en circulation ne l'est pas.
4. Un clavier « progressif » (courbe de direction plus douce à haute vitesse) n'a **pas** amélioré ces mesures : il est proposé en option (calibrage), pas par défaut.

## 3. Constats → décisions

| Constat | Risque pour le joueur | Réponse |
|---|---|---|
| Direction numérique trop brute à haute vitesse | Abandon dans les premiers virages, sentiment « le jeu est injuste » | Aide à la conduite (3 niveaux), calibrage de la sensibilité / zone morte / retour au centre |
| Aucune information sur la vitesse maximale en virage | On apprend en tapant dans le mur | Conseils à l'écran **LÂCHE / FREINE** (option) calculés avec la vraie limite d'adhérence |
| Départ à 22 voitures sur 2 files, à 9 m les unes des autres | Carambolage dès la première seconde | Début de course protégé : dégâts du joueur ×0,5 pendant 6 s (aide légère) ou ×0,25 pendant 10 s (aide forte) |
| Gaz tenu au pouce sur téléphone | Fatigue, pouce qui cache l'écran | **Gaz automatique** (option) ; volant **ou flèches** ; disposition gaucher ; taille et visibilité réglables |
| Argent accumulé sans usage une fois le garage au maximum | Perte de sens de la progression | Quatrième amélioration (équipe des stands : arrêts plus courts, réparations moins chères) ; gains de carrière réduits |
| Les adversaires ne progressaient pas en accélération ni en freinage alors que le garage améliore ces points (+40 % d'accélération au maximum) | Joueur surpuissant à partir de la 10e course | Les adversaires progressent aussi en accélération et freinage (valable aussi en course rapide) |

## 4. Rééquilibrage chiffré

* Progression des adversaires par « âge » : vitesse max +0,22 m/s, adhérence +0,07, **accélération +0,145, freinage +0,05** par pas (ces deux derniers sont nouveaux).
* Carrière — divisions (allure en virage, erreurs, âge des adversaires, multiplicateur de gains) : Ligue 0,96 / 0,5 / 0 / ×0,5 ; Série 0,98 / 0,8 / 8 / ×0,65 ; Élite 0,997 / 1,0 / 16 / ×0,85 ; Légende 1,015 / 1,2 / 24 / ×1,1.
* Les primes de sponsors suivent le multiplicateur de gains de la division (sinon une manche de Ligue payait comme une manche de Légende).
* Aide forte : vitesse en virage = 95 % de la limite d'adhérence ; aide légère : 104 %.

**Simulation de carrière** (pilote IA servant de joueur, achats automatiques, 8 saisons, niveau Confirmé) :

| Niveau du pilote simulé | 1re montée | Division reine atteinte | Remarque |
|---|---|---|---|
| Faible (0,25) | fin de saison 3 | saison 7 | milieu de peloton les deux premières saisons (10e–13e) |
| Moyen (0,55) | fin de saison 2 | saison 5 | gagne parfois en Ligue/Série, lutte en Légende |
| Fort (0,85) | fin de saison 1 | saison 5 | **relégué** en Légende à la saison 7 (18e), remonté à la saison 8 : la division reine n'est pas acquise |

Réserves : ce pilote ne se trompe jamais et n'a pas de limite d'entrées ; un humain sera moins régulier. À recaler après des parties réelles.

## 5. Calibrage de l'interface (RÉGLAGES → Calibrage des commandes)
Test en direct (barre de direction + voyants gaz / frein, commandes tactiles visibles au-dessus du panneau) ; sensibilité 70–130 %, zone morte, retour au centre et finesse du clavier, volant ou flèches, gaucher, taille S–XL, visibilité, taille de l'affichage. Ouvert automatiquement à la création d'une carrière.

## 6. Mode Carrière
* **Structure** : saison = 6 manches (5 circuits au hasard + une finale de 12 tours à points ×1,5). Une seule piste physique : les « circuits » changent de longueur (6 à 12 tours), de lumière et de conditions (adhérence, usure des pneus, erreurs adverses, gains).
* **Points** : 1er 40, puis 37 − rang (2e 35 … 22e 15), abandon 4. Départ de chaque manche selon le classement.
* **Divisions** : Ligue Régionale → Série Nationale → Coupe Élite → Grand Prix Légende ; montée aux 5/5/4 premiers, descente aux 4/4/5 derniers.
* **Contrat de saison** (un parmi : top N, victoire, podiums, aucun abandon, battre le rival), **rival** (prime à chaque manche où on le devance), **primes** de classement et de promotion.
* **Adaptation automatique** (désactivable) : ±0,4 % d'allure adverse par manche, plafonnée à ±2 %, selon les 3 derniers résultats.
* **Sauvegarde** : progression de carrière séparée de la course rapide ; reprise exacte, y compris pendant le bilan de saison ; données validées à la lecture.

## 7. À vérifier avec de vrais joueurs
Cinq à huit personnes (téléphone et clavier, dont des débutants), sans explication, une manche de carrière chacune. À relever : temps jusqu'au premier tour terminé, nombre d'abandons et de « R » (replacer), moment où le joueur ouvre les réglages, niveau d'aide choisi, envie de relancer une manche (oui/non), et trois questions ouvertes (« qu'est-ce qui t'a énervé ? », « qu'est-ce qui t'a plu ? », « qu'as-tu compris des contrats ? »). Critères d'échec : plus d'un joueur sur trois abandonne la première manche, ou plus de la moitié ne trouve pas le calibrage.
