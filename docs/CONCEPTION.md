# Problèmes de conception (chasse du 25 décembre 2026)

Question posée partout : « Est-ce qu'un passionné de cette catégorie trouverait ça normal ? » Méthode en 14 points :
[plan de la recherche](https://claude.ai/artifact/1FeS3nURUyUShJfqJJxZLU). Mesures faites dans le jeu, 24 catégories et 71 circuits.

## Casse le plaisir

| N° | Problème | Preuve | État |
|---|---|---|---|
| 1 | En drift, on ne peut pas drifter | Meilleur angle possible aux commandes : 13° pendant 0,5 s en Arcade, 7° en Réaliste ; les points demandent 14°. Pas de frein à main. L'adversaire, lui, ne glisse qu'à l'image (`driftVis`) et marque 19 090 points | corrigé (lot 1) |
| 2 | Sur la terre, on ne glisse pas non plus en Réaliste | Sprint car 6°, modified 7°, midget 7°, rallycross 8° | corrigé (lot 1) |
| 3 | Rouler à contresens ne provoque rien | 8 catégories essayées, 10 s à contresens : aucun message, aucune règle dans le code | corrigé (PR 90) |
| 4 | Les mêmes commissaires partout | Foncer dans les autres 30 s : rien en karting ni en tondeuse ; avertissements et pénalités « purgées au prochain arrêt » en drift et en camion monstre, qui n'ont pas d'arrêt ; « pas de dépassement dans la zone » pendant un derby | corrigé (PR 90) |
| 5 | On attend trop avant de conduire | Course rapide, du chargement au feu vert, sans rien passer : 28 à 63 s (départ lancé : 52 à 63 s) | fait (lot 1) : 9 s au départ arrêté, 25 s au départ lancé |

## Absurde

| N° | Problème | Preuve | État |
|---|---|---|---|
| 6 | Un seul réservoir pour tout le jeu | `FUEL.tank` = 90 L : kart, tondeuse, camion monstre, Grand Prix. La Formule électrique affiche « Carburant 84 L » | corrigé (lot 1) |
| 7 | Le public est à la même distance partout | Premier rang à 28-38 m du bord de la piste sur les 12 lieux mesurés (30 m derrière le mur, fixe dans `04-world.js`) : petit ovale, kartodrome, stade, ville, grand circuit | corrigé (PR 93) |
| 8 | Le mur suit la piste à distance constante | 57 circuits sur 71 : aucun dégagement plus large au bout des lignes droites ou dans les virages rapides | corrigé (PR 93) |
| 9 | Le même portique avec feux partout | Pelouse des tondeuses, stade des camions monstres, arène de derby ; bas-côté en asphalte à ligne jaune autour de la terre et de l'herbe | corrigé (PR 93) |
| 10 | L'écran de stratégie d'une grande équipe partout | Plans à 1 et 2 arrêts en karting, derby, midget ; mélange de carburant et répartition des freins sur une tondeuse | corrigé (PR 90) |
| 11 | Les mêmes réglages partout, avec les mêmes effets | Appui aérodynamique sur une tondeuse, un kart, une voiture de derby ; effets identiques dans les 6 catégories mesurées | corrigé (PR 90) |
| 12 | Des Grands Prix sur des circuits trop petits | 14 des 28 circuits font moins de 3,3 km (le plus court : 1,8 km) ; les vrais vont de 3,3 à 7 km | fil du week-end de Grand Prix |
| 13 | Le kart a deux fiches contraires | La fiche décrit un kart à boîte (48 ch, 135 km/h), le jeu lui donne un seul rapport | corrigé (lot 1) : boîte à six rapports |
| 14 | Des qualifications au chrono en derby | Règles « Complet » en course rapide | corrigé (PR 90) |

## Le test à l'aveugle

La personne avait donné trois repères : le drift, le réservoir du kart, les gradins. Les trois sont ressortis des mesures générales
(n° 1, 6 et 7). Limite : ils étaient connus avant de commencer, le test n'est donc pas complètement aveugle. Pour les gradins, la mesure
est de 28 à 38 m, pas 15.

## Les réglages (26 décembre)

Chaque réglage a été comparé à sa phrase. Les modes moteur agissent (mesuré dans toutes les catégories qui en ont), mais « Puissance » ne coûtait rien en
Arcade. Liste, mesures et corrections : [REGLAGES.md](REGLAGES.md).

## Lot 1 : glisse, réservoirs, kart à boîte

**La glisse** (`slideStep`, js/05-car.js). La caisse prend un vrai angle par rapport à la trajectoire (`car.sb`). Le mouvement est calculé
dans l'axe de la trajectoire, puis la caisse est tournée : la voiture reste conduisible à 40° de dérive. Chocs, murs, caméra, traces, fumée,
son et points lisent la vraie caisse. Une vraie perte d'adhérence (`car.vl`) s'ajoute toujours par-dessus.

- Drift, au volant : volant + frein (ou volant à fond gaz ouverts) lance le dérapage. Volant dans le virage : plus d'angle, plus serré.
  Contre-braquage léger : plus large. Contre-braquage franc : la voiture repart de l'autre côté. Gaz coupés, volant droit : elle se remet en ligne.
- Terre (sprint, midget, modified, rallycross, derby, tondeuse, camion monstre) : l'angle vient tout seul avec la charge du virage
  (`SLIDE_DEG`, js/05c-bodies.js), seulement là où le sol est en terre. Les temps au tour ne changent pas.
- L'adversaire de drift glisse pour de vrai et ses points viennent de son vrai angle (avant : une rotation de l'image).
- Trouvé en chemin : la force d'un choc (`car.impact`) ne revenait jamais à zéro. Une seule touchette bloquait le score de drift jusqu'à l'arrivée.

| Meilleur angle tenu | Avant | Après |
|---|---|---|
| Drift | 13° pendant 0,5 s | 36 à 50°, tant qu'on veut |
| Sprint car, midget (Réaliste) | 6 à 7° | 28 à 30° |
| Modified, tondeuse (Réaliste) | 7° | 18 à 22° |

**Les réservoirs** (`FUEL.TANK`, js/04b-phys.js), en litres. Ce sont des ordres de grandeur pris dans les vraies disciplines, pas des fiches
techniques : kart 9, tondeuse 5, derby 20, legends 21, rallycross 25, drift 40, formule régionale 45, midget 60, stock-car et camions 68,
monoplaces d'ovale 70, prototype et camion monstre 75, anciennes et late models 83, hypercar et super-modified 90, sprint car 95,
modified et tourisme 100, GT 120, Grand Prix 145, poids lourds 200. Un plein dure le même temps qu'avant et pèse autant en proportion : l'équilibre des courses
ne bouge pas. Formule électrique : plus aucun carburant affiché ni réglable.

Banc : `node tools/harness/glisse.js`.

### Attente avant de rouler (n° 5)

- Course rapide : la présentation d'avant-course ne se joue en entier que la première fois sur un circuit avec une catégorie, puis une version
  courte. La carrière garde la présentation complète.
- Karts à boîte : départ arrêté sur une grille serrée en quinconce, comme en vrai (`Starts.kartStand`), au lieu d'un tour de lancement.
- Départ lancé : le feu vert tombe au plus tard 14 s après le début du lancement (28 s avant).
- Mesures : 9 s au départ arrêté, 25 s au départ lancé (28 à 63 s avant) ; pas plus d'accrochages dans les 20 secondes qui suivent.

## Seconde recherche : la carrière et les écrans de chaque sport

Toutes les pages de carrière, l'écran des réglages et les phrases des commentateurs, relevés dans les 24 catégories puis comparés.

| Problème trouvé | Preuve | État |
|---|---|---|
| Le même arbre de pièces partout | 13 pièces identiques dans 24 catégories : freins carbone et pistolets pneumatiques sur une tondeuse | fait (lot 2) |
| Des arrêts plus courts là où l'on ne s'arrête jamais | branche « Stands » en karting, derby, terre, drift… | fait (lot 2) |
| Les tondeuses ne courent jamais sur l'herbe | carrière : trois kartings en boucle, finale « Championship Final 400 » | fait (lot 2) |
| Derby, monstres et tondeuses suivent la saison des stock-cars | 12 manches, finale de stock-car | fait (lot 2) |
| Camions monstres sur les pistes de rallycross | note « tour joker obligatoire » | fait (lot 2) |
| Sprint cars et midgets sur l'asphalte | ovales courts goudronnés au calendrier | fait (lot 2) |
| Un championnat de drift qui commence sur la glace | première manche au Lac Gelé, −1 °C | fait (lot 2) |
| Le derby annoncé en « 20 tours » | il se finit au dernier qui roule, en 3 minutes au plus | fait (lot 2) |
| « Départ : tirage au sort » | les qualifications ou les manches qualificatives fixent la grille | fait (lot 2) |
| « Lance les qualifications » | dit aussi dans les sports sans qualifications | fait (lot 2) |
| Choix du carburant sans ravitaillement | le jeu remplaçait la valeur choisie | fait (lot 2) |
| « Appui aérodynamique » et « Raideur de suspension » sur un kart | un kart n'a ni aileron ni suspension | fait (lot 2) |
| Des « Slicks » sur la terre et l'herbe, des pneus pluie dans des séries qui ne courent pas sous la pluie | écran des réglages | fait (lot 2) |
| L'ingénieur corrige la glisse en drift et sur terre | « L'arrière décroche » : c'est le but | fait (lot 2) |
| Commentaires faux au derby et en drift | « C'est le dernier tour », « Gros accrochage, drapeau jaune » en plein derby | fait (lot 2) |
| En Arcade, un kart ne freine presque jamais | 1 à 6 % du tour selon le kartodrome (13 à 18 % en Réaliste) ; au Kart Arena, 101 km/h au virage le plus lent | corrigé (lot 3) : 6 à 11 %, 81 km/h |
| Un camion monstre coûte le prix d'une tondeuse | même échelle d'argent (`js/13n-argent.js`) | corrigé (lot 3) : dix fois plus |

## Lot 2 : la carrière adaptée à chaque sport

- **Pièces** (`TECH_KIT`, `js/13f-career4.js`) : quinze listes de noms selon le sport. Mêmes places et mêmes identifiants : une carrière commencée
  garde ses pièces. Sans arrêt en course, la branche « Stands » devient « Préparation » (usure, accélération, dégâts). Sans aspiration, la pièce
  qui la travaillait donne autre chose.
- **Calendriers** (`SPORT_OUT`, `SPORT_HOME`, `js/13e-catcareer.js`) : neuf épreuves nouvelles pour les tondeuses, le derby et les monstres, avec leurs
  finales. Une saison déjà commencée garde son calendrier (`calS`, comme `calC`) ; le nouveau arrive à la saison suivante.
- **Réglages** (`SETUP_SPORT`, `js/04b-phys.js`) : mêmes effets, mots du sport (couronne et arbre arrière du kart, poulies de la tondeuse, écart entre roues sur terre). Les réglages
  absents d'une voiture viennent de `js/05z-sports.js` (PR 90).
- **Pneus** : noms par sport dans `js/05z-sports.js` (PR 90). Modifieds, sprint cars et midgets n'ont plus de pneus pluie.
- **Commentateurs** (`CAST_NOT`, `CAST_OWN`, `js/14b-audio2.js`).

Règle : un nouvel écran ou une nouvelle phrase commune se vérifie dans une tondeuse, un derby et une midget avant d'être gardée.

## Troisième recherche : personnages, fans, modes, en ligne

Sept saisons simulées en tondeuse et en monoplace, deux ans de défis du jour tirés un par un, toutes les options du salon en ligne.

| Problème | Preuve | État |
|---|---|---|
| Le meilleur pilote de tondeuse a autant de fans qu'une star du Grand Prix | 134 000 fans après 7 saisons ; un seul plafond (250 000) pour tous les sports | corrigé (lot 4) : `FANS_OF` |
| Un « titre des constructeurs » en tondeuse et en karting, et une usine qui « en profite » | message de fin de saison, page Saison, écurie | corrigé (lot 4) : `Meta.ctr`, le mot reste au Grand Prix |
| Des défis du jour impossibles à gagner | « gagne 10 places » en partant 6e ; « 15 dépassements » en drift ou en derby ; pluie sur un ovale où l'on ne court pas mouillé | corrigé (lot 4) : `Modes.fair` |
| Un rallycross à 22 voitures dans les défis et les scénarios | la limite de la catégorie (6) n'était lue que dans les coupes | corrigé (lot 4) : `Rules.fieldSize` |
| Des épreuves annexes de carrière qui n'existent pas dans le sport | contre-la-montre en derby, relance en double file en karting, panne sèche en tondeuse | corrigé (lot 4) : `sideList` |
| Des phrases sur des pièces absentes | « mon aileron arrière » en karting, « ses rétroviseurs » en sprint car, « les stands sont là pour ça » sans stands, « range son casque après 39 ans » | corrigé (lot 4) |
| Une durée à choisir pour un derby en ligne | un derby finit quand il ne reste qu'une voiture | corrigé (lot 4) : `netLaps` |
| Deux caractères ne servent à rien dans certains sports | « Roi de la pluie » dans une série qui ne court que sur le sec, « Spécialiste des ovales » en karting ; le joueur ne les voit nulle part | laissé |
| La monoplace électrique mène au Grand Prix | filière karting, régionale, électrique, Grand Prix ; un passionné attend une formule de promotion entre la régionale et le Grand Prix | corrigé : Formule Espoirs, l'électrique devient une voie à part ([CATEGORIES.md](CATEGORIES.md)) |

Règle : un défi tiré au sort passe par `Modes.fair` ; une nouvelle catégorie reçoit son plafond de fans (`FANS_OF`).

## Quatrième recherche (26 décembre 2026) : le menu et l'écran disent-ils la vérité ?

La personne a trouvé elle-même un défaut que trois recherches avaient laissé passer : se mettre dernier sur la grille et se voir 29e sur 30. Les
recherches d'avant comparaient les sports entre eux ; aucune ne vérifiait que ce que le joueur choisit est ce qui se passe. Nouvelle question,
posée à chaque réglage, chaque chiffre et chaque phrase : **la course fait-elle exactement ce qui est écrit ?**

Méthode : un pilote automatique choisit une option au menu, court, et on lit côte à côte le texte à l'écran et l'état réel de la course.

| Problème | Preuve | État |
|---|---|---|
| Parti dernier sur 30, affiché 29e (et une place de trop à toutes les places paires) | les deux voitures d'une rangée étaient à égalité parfaite, et le joueur gagnait l'égalité | corrigé : une seule grille (`Starts.slot`), en quinconce au départ arrêté ; `Game.updateRanking` garde la grille jusqu'au feu vert |
| « Grille inversée » plaçait le joueur avant-dernier | défi spécial | corrigé |
| Au départ arrêté, 4,5 m entre deux places | 16 m entre deux voitures d'une même file en Grand Prix | corrigé (`Starts.gap`) : moins de chocs au premier virage en ville |
| Une course « 5 min » durait 3 à 4 min | temps au tour de référence trop long de 5 à 35 % selon la catégorie | corrigé : vrais temps mesurés (`js/05zt-tours.js`, `lapReal`), 4,6 à 5,3 min |
| « Usure accélérée : beaucoup d'arrêts, même en course courte » | 0 arrêt en 5 min, le même rythme qu'en « Réalistes » | corrigé : un arrêt en 5 min |
| L'or du contre-la-montre donné à un pilote moyen en endurance, dur en kart | mêmes 92 % d'un temps de référence faux | corrigé : `ttGoal`, même exigence partout, selon la conduite choisie |
| Une médaille gagnée en Grand Prix s'affichait aussi en kart sur le même circuit | rangée par circuit seulement | corrigé : par catégorie et par circuit (`ttKey`) |
| Au départ, l'essence annonçait 8,4 tours pour une course de 9 | même temps de référence | corrigé (`lapRace`) |
| Écarts en secondes gonflés d'un quart au premier tour | même temps de référence | corrigé (`lapRace`) |
| Le vainqueur prenait le « meilleur tour » après l'arrivée | tour de rentrée chronométré | corrigé |
| À contresens, en s'arrêtant un instant toutes les 9 s, on n'était jamais replacé | trois pénalités, aucun replacement | corrigé : replacé dès la 2e fois |
| « Légende » faisait plus d'erreurs que « Facile » | fautes : 0,65 en Facile, 1,4 en Difficile | corrigé : l'ordre est remis à l'endroit, divisions comprises |
| Grand Prix et Formule Espoirs de 5 min : parti 22e, gagné avec 10 s d'avance | tous les adversaires s'arrêtaient pour leur deuxième gomme ; en règles « Simples », le joueur n'était pas puni de l'oublier | corrigé : règle à partir de 6 min (toujours en carrière), punie même en « Simples », comme l'arrêt obligatoire, le tour joker et les relais (`Rules.FORMAT`) |
| Derby : le plateau restait en tas, à pousser sans rien casser | 20 voitures sur 20 en piste à la fin, vitesse moyenne de 8 km/h | corrigé : une voiture collée recule pour reprendre de l'élan ; la tôle fatigue après une minute |
| Derby : « Kowalski remporte la course ! » alors que 12 voitures roulaient encore | le derby s'arrête quand le joueur est détruit | corrigé : le commentateur et les résultats disent que le classement se fait aux dégâts |
| Derby : essence, « Stands conseillés », meilleur tour | aucun stand, aucun tour | retirés ; la colonne s'appelle « Dégâts » |
| Sur la grille, de l'essence pour 5,6 tours dans une course de 6 sans arrêt prévu | marge de 5 % seulement | corrigé : 30 % sans arrêt prévu, 12 % par relais |
| Après un départ lancé, 1,8 tour d'essence affiché au lieu de 3,5 ; des adversaires rentraient pour rien | le premier tour mesuré en comptait deux | corrigé |
| « Box, box ! » dans une course où personne n'a besoin de s'arrêter | plan calculé avant la mesure du 2e tour | corrigé : l'ingénieur attend la mesure |
| « Pense aux stands » pour l'essence en Grand Prix, drift ou kart | pas de ravitaillement dans ces sports | corrigé : « lève le pied avant les freinages » |
| Le 13e avec un écart plus petit que le 12e | chaque écart calculé avec l'allure de sa propre voiture | corrigé : l'allure du meneur pour tous |
| « Podium ! » après avoir perdu un duel | 2e sur 2 | corrigé (`isPod` : plus de trois partants) |
| « Toi mène devant Tanaka », « Toi termine deuxième » | phrases écrites pour les adversaires | corrigé : phrases pour le joueur |
| Élimination : « Rossi remporte la course ! » quand on est éliminé 9e | les autres courent encore | corrigé |
| « Course terminée, P11 », puis 18e au classement | 10 s de pénalité ajoutées après | corrigé : l'ingénieur annonce la pénalité |
| Rallycross : tour joker rappelé une seule fois, sur la grille, et jugé avant le dernier tour | le dernier tour compte pourtant | corrigé : rappel à deux tours de la fin, jugé après le couloir du dernier tour |
| Camions monstres, terre : « STAND » et nombre d'arrêts au classement | on y répare, on ne s'arrête pas | corrigé : « RÉPARE » |

Bancs permanents : `promesses` (chaque choix du menu face à la course) et `tours-vrais` (temps au tour ; après un changement de conduite ou un nouveau
circuit : `node tools/audit/tours-vrais.js --ecrire`).

## Cinquième recherche (26 décembre 2026) : un vrai joueur peut-il finir ?

La personne a trouvé elle-même qu'en Formule électrique, en début de carrière, la batterie se vide au dernier tour et la voiture reste bloquée à 175 km/h.

**Pourquoi quatre recherches l'ont raté.** Tous les essais faisaient conduire la voiture du joueur par l'IA, et l'IA économise toute seule : elle connaît la
réserve et lève le pied avant les freinages. Le banc de la batterie disait « aucune panne » parce qu'il ne comptait même que les adversaires. Un joueur, lui,
garde le pied au plancher. Nouvelle règle : **ce qui touche le joueur s'essaie avec une conduite de joueur**, voiture neuve, pédales à fond, aucun savoir caché.

| Problème | Preuve | État |
|---|---|---|
| Batterie vide dans le dernier tour, toujours | 9 courses sur 9 (3 conduites, 3 durées), à zéro de 12 à 82 s | corrigé : budget calculé pour le joueur (`FE_USE`, `FE_GO`) ; à fond en Arcade, il reste de la marge |
| Aucun avertissement avant la panne, ni pendant | seul un « −3 sur le plan » difficile à comprendre | corrigé : « à la fin +4 % », la radio prévient, et l'écran dit « LÈVE LE PIED » au bon endroit |
| Batterie vide : 55 % de la vitesse, course perdue | 167 à 179 km/h | corrigé : 80 % |
| « Mode attaque : la batterie, elle, ne revient pas » : il ne coûtait rien | à fond, on consommait même un peu moins avec | corrigé : 10 % de plus pendant l'attaque |
| Essence juste : « lève le pied avant les freinages », sans dire où | même message que pour la batterie | corrigé : même aide à l'écran |
| Les adversaires tombaient aussi en panne, 6 à 21 par course | la conduite avait changé depuis le calage : une course à fond demandait 1,2 à 1,6 batterie au lieu de 0,97 à 1,05 ; le banc `batterie-fe` n'était pas dans la liste des tests | corrigé : remesuré (`FE_FIT`), 12 courses sans panne, banc ajouté à la liste |
| Écran partagé : les joueurs 2 à 4 avaient la batterie d'un adversaire | lecture du code | corrigé |

Les 23 autres catégories où l'on court jusqu'à l'arrivée ont été essayées de la même façon : essence, pneus et moteur tiennent.

Banc permanent : `tenir` (`--tout` pour toutes les catégories, conduites et durées ; `--mesure` pour recaler `FE_USE` après un changement de conduite).

## Salon en ligne et classements (26 décembre 2026)

Même question que la quatrième recherche, posée au jeu à plusieurs : **ce que le salon annonce est-il ce que chacun joue, et tout le monde voit-il la
même arrivée ?** Trois joueurs, 25 catégories, réglages tirés au sort. Circuit, durée, conduite, nombre de voitures, météo, heure, usure et règles étaient
déjà identiques chez tous. Le reste :

| Problème | Preuve | État |
|---|---|---|
| Sur la grille, chacun se voyait devant la voiture d'à côté | toutes les catégories | corrigé par la grille unique (`Starts.slot`) ; au derby, même ordre chez tous |
| L'hôte gagnait les arrivées au coude à coude | il comptait l'arrivée des autres quand il la voyait, avec le retard du réseau | corrigé : chacun donne le temps de sa montre (`NetRace.meApply`) |
| Drift : des points différents sur chaque écran, qui montaient encore après l'arrivée | 2 561 points chez soi, 3 520 chez l'adversaire | corrigé : les points viennent du pilote |
| Drift : « VICTOIRE ! » à côté de « Arrivée 2e / 2 » | le bilan était figé en passant la ligne | corrigé : le bilan attend le classement officiel, l'écran dit « Place provisoire » |
| Derby : 8e dans son bilan, 1er au classement | chaque appareil calculait les dégâts de tout le monde | corrigé : chacun ses dégâts, l'hôte prononce la fin |
| Derby : l'hôte éliminé arrêtait la course des autres | lecture du code, puis banc | corrigé : le derby continue |
| « Places libres : 6 » en drift, où l'on court à deux | 8 places affichées partout | corrigé : `NetRoom.cap`, aussi dans la liste publique |
| Les dégâts choisis par l'hôte n'étaient pas montrés aux invités | carte « La course » | corrigé |
| Météo « Variable » annoncée là où la série ne court que sur le sec | ovales | corrigé : « Sec » |
| Salon public en championnat : le circuit de la première manche, toujours | annonce du salon | corrigé : la manche à venir |
| L'hôte qui revient au salon arrête la course de tous, et l'écran disait « les autres finissent leur course » | `resultsBack` | corrigé : prévenu, un second appui confirme ; les invités lisent que l'hôte a arrêté |
| 134 classements du monde sur 329 n'existaient pas, et l'écran promettait « le premier record sera le tien ! » | temps refusé sans un mot ; le chrono de la semaine du 26 décembre en faisait partie | corrigé dans le jeu (temps gardé, écran honnête) et dans la base (`supabase/ovalia-4-tous-les-tableaux.sql`, appliqué) |
| Une voiture d'époque affichait le classement de la voiture d'aujourd'hui | contre-la-montre | corrigé : l'écran dit qu'il n'y en a pas |
| Deux temps différents affichés égaux au classement | dixièmes seulement | corrigé : centièmes |

Banc permanent : `arrivees-en-ligne`.

## Carrière : ce qui est annoncé, ce qui arrive

Recherche du 26 décembre 2026 : chaque promesse de la carrière (argent, objectifs, offres, améliorations, messages) comparée à ce que fait le jeu, en
simulant une saison dans les 25 catégories. Banc : `tools/harness/carriere-vraie.js`.

| Problème | Preuve | État |
|---|---|---|
| Le championnat de drift n'avait que deux pilotes | on courait à deux, toujours contre son coéquipier ; les 20 autres finissaient la saison à 0 point | corrigé : un vrai tableau de 16, des huitièmes de finale à la finale, un adversaire différent à chaque duel |
| En rallycross, quatre pilotes couraient toute la saison et les autres une manche sur neuf | 9 pilotes à 0 point, toi 4e au pire si tu finissais ; même défaut, moins fort, chez les monstres (12 voitures), les tondeuses, les modifieds et les petits ovales (16 à 18) | corrigé : les places se gagnent en qualifications, les non qualifiés sont classés derrière et marquent |
| Une victoire payée moins que la prime annoncée | rallycross : 6 000 € annoncés, 4 000 € payés ; drift : 5 000 € et 1 150 € | corrigé : la place est payée telle quelle |
| Primes de la manche annoncées sans son bonus | la finale paie 40 % de plus, « Mon argent » ne le disait pas | corrigé : « Ce que rapporte la prochaine course » donne les montants exacts, avec le rival, la course sprint et le classement final |
| Une course sprint simulée ne payait rien | la même, conduite, payait | corrigé |
| L'écran des gains ne tombait pas juste | salaire, sponsor et produits dérivés comptés dans le solde mais pas écrits ; « Inscription −0 € » pour un pilote qui ne paie rien | corrigé : les lignes font le total |
| « Course éclair, pour les mêmes primes » payait 60 % de plus | reste d'un temps où la prime suivait la distance | corrigé |
| « La course la plus longue de la saison » ne l'était pas | toujours faux en endurance, une fois sur cinq en Grand Prix | corrigé : « bien plus longue que d'habitude » |
| « Départ : résultat des qualifications » sans qualifications | carrière réglée sans qualifications : la grille suit le championnat | corrigé |
| « Plus la prime est grosse, plus l'objectif est difficile » : faux | objectif tiré au hasard : la plus grosse prime pouvait demander le plus facile | corrigé : trois niveaux, du plus sûr au plus dur, la prime monte avec |
| Signer dans une autre catégorie gardait l'ancien contrat | fiche du pilote : ancienne écurie, ancien salaire, ancien objectif, ancienne filière | corrigé : même chemin que les autres offres |
| Le garage montrait les chiffres d'une stock-car | 268 km/h pour un kart (vrai : 131), une tondeuse (83), un Grand Prix (364) ; « +200 kg » sur un kart | corrigé : les chiffres de ta voiture |
| « Équipe aux stands » vendue là où l'on ne s'arrête jamais | karting, tondeuse, rallycross, monstres, drift, derby : un quart des points de l'écurie pour rien | corrigé : retirée, l'écurie n'y dépense plus |
| Voie « Précision » : « réparations moins chères » | la valeur n'était lue nulle part | corrigé : réparations 10 % plus rapides par niveau, et moins chères pour un patron |
| Voie « Aéro » choisie seule par l'écurie en tondeuse, drift, derby, monstres | elle ne sert qu'à l'aspiration : il ne restait que le défaut | corrigé : l'écurie y prend « Blindage », et l'écran le dit |
| Entraînement payant pour une compétence sans effet | Pluie dans une série qui ne court que sur le sec, Économie sans essence, Dépassement sans aspiration | corrigé : plus vendu, la raison est écrite |
| « Fans +6 % » alors que le plafond freine | à 240 000 fans, +6 % en donnait 576 | corrigé : le vrai nombre de fans, de réputation et de moral |
| « Un sponsor insistant : 2 500 € » payait un autre montant | selon la catégorie | corrigé |
| Bilan de saison avec les noms de la saison suivante | un pilote parti à la retraite était remplacé par le débutant jusque dans le classement | corrigé |
| « La voiture progresse pendant l'intersaison » pouvait reculer | tirage au sort de ±0,03 | corrigé : jamais de recul |
| Prime de promotion sans promotion | championnats du monde (une seule division) | corrigé |
| Avec une pénalité en secondes à l'arrivée, points et prime d'une place, une autre place au classement | 10 s ajoutées en Grand Tourisme : payé 10e, classé 19e une fois tout le monde arrivé | corrigé : les voitures qui finiront avant ton temps pénalisé sont classées tout de suite (`Rules.penPast`) |
| L'offre du champion et celle de l'agent, payé, pouvaient disparaître | liste coupée à six, dans l'ordre d'arrivée | corrigé |
| Objectif « Fonder ton écurie » et trophées « manager », « 1 000 000 de fans » impossibles | le mode manager n'existe plus, le public plafonne à 250 000 | corrigé : écurie rachetée, victoire et titre de patron, 150 000 fans |
| « 10 000 fans ! » envoyé plusieurs fois ; « Choisis ton sponsor dans ÉCURIE », page disparue | messages | corrigé |

Règles : une prime affichée se calcule avec `Argent.next` (la même formule que le règlement) ; un sport à petit plateau passe par `Weekend.qualify` ;
le tableau de drift est dans `cr.wk.duel` (`Weekend.duel`, `js/15zze-weekend.js`).
Un message qui annonce un gain passe par `Career2.mark` puis `Career2.gains` ; une compétence sans effet se déclare dans `Career2.useless` ; les
améliorations utiles viennent d'`Argent.upsOf`.

## Sixième recherche (26 décembre 2026, soir) : regarder et mesurer, au lieu de lire

### Pourquoi les recherches d'avant ont regardé à côté

- Elles partaient du code, des textes et des chiffres. Un défaut qui ne se voit qu'à l'image, au mouvement ou au toucher leur échappait.
- Chacune reprenait la forme de la dernière plainte (glisse, puis promesses, puis superpositions). Personne ne balayait le reste.
- Un point était « fait » quand le code existait, pas quand un joueur le voyait.
- Un pilote automatique conduisait. Au téléphone, les bancs appuyaient sans jamais glisser, et n'essayaient pas les cinq directions.
- Aucune liste de ce qui **manque** : on ne trouve pas une absence en lisant ce qui est là.

### La méthode

1. Photographier tout : 25 catégories sous quatre angles, dont la vue de derrière, et 71 circuits en quatre points, puis 18 vus du ciel.
2. Mesurer ce qui doit obéir au monde réel : le premier objet sous un rayon vertical doit être la route ; les roues restent au sol ; la voiture suit la pente.
3. Chercher ce qui est identique dans les 25 catégories alors que ça devrait changer.
4. Comparer chaque nom et chaque texte de circuit avec ce qu'on voit.
5. Chercher le code mort : une instruction avalée par le commentaire de sa propre ligne ne fait aucune erreur.
6. Au téléphone, glisser sur l'écran et regarder quel réglage a changé.

### Ce qu'elle a trouvé

État au 26 décembre à 20 h 30. « Envoyé » : le fil a reçu le constat, la correction n'est pas vérifiée. À la vérification finale, refaire la mesure ou l'image, pas relire le code.

| N° | Défaut | Preuve | Fil | État |
|---|---|---|---|---|
| 1 | La route disparaît sous l'herbe sur 7 circuits : bois, cypres, plateau, lacets, combe, dunes, vallees. Jusqu'à 1 910 m sur 2 672 (plateau) | rayon vertical et images ; le sol plat est à −1,6 m, la route descend jusqu'à −22 m | pause, doigt et piste | corrigé (PR 128), mesure refaite : route dégagée sur les 7 |
| 2 | « Code-barres » sur la piste | `15zn-matieres.js`, ligne avalée par un commentaire | pause, doigt et piste | fusionné (PR 126) |
| 3 | En roulant, la voiture monte à plat : jusqu'à 3° de retard sur la pente | mesure à 55 m/s sur vallon, rx1, col | pause, doigt et piste | corrigé (PR 128), mesure refaite : 0,2° au plus sur ces trois circuits |
| 4 | Au freinage, les roues basculent avec la caisse : à 1,5 g, l'avant s'enfonce de 3 à 12 cm dans la route | point le plus bas de la voiture, 5 catégories | pause, doigt et piste | envoyé ; toujours là après la PR 128 |
| 5 | Roulis et plongée identiques pour toutes les catégories (1,8° et 3,4° à 2 g) | `syncCar`, 6 catégories mesurées | pause, doigt et piste | envoyé |
| 6 | Autres lignes avalées : jet d'eau de la fontaine (`05i-tracks4.js`), transparence des nuages (`15-game.js`) | lecture du code | pause, doigt et piste | envoyé |
| 7 | Schéma des dégâts : 3 dessins pour 25 catégories | `CarMap`, `15zzm-schema.js` | écran de course | envoyé |
| 8 | Au téléphone, toucher l'en-tête du classement change un réglage enregistré | glissement, directions 0, 1 et 2 | écran de course | envoyé |
| 9 | Bouton STANDS affiché en rallycross | image ; règle du sport à contrôler | écran de course | envoyé, à confirmer |
| 10 | Pneus arrière cachés vus de derrière : stock-car, late, anciennes, rallycross, GT, proto, hypercar, drift | images | hypercars et voitures | envoyé |
| 11 | Lames du diffuseur qui dépassent comme un peigne : GT, proto, hypercar, drift | images | hypercars et voitures | envoyé |
| 12 | Hypercar et proto se confondent, plusieurs monoplaces aussi ; mêmes jantes, livrée, numéro et lettrage de pneu presque partout | images | hypercars et voitures | envoyé |
| 13 | Pilote de la tondeuse fait d'un bloc et d'une boule | images | hypercars et voitures | envoyé |
| 14 | Page « Préparer » : 393 mots, 22 commandes, 7,3 écrans de haut au téléphone ; 15 sous-pages dans la carrière ; aucun jour entre deux courses | mesure sur `carriere.json` | carrière et argent | corrigé : voir `docs/CARRIERE.md`, « Les jours » et « La voiture » |
| 15 | La Rivière sans rivière, les Remparts sans remparts ni citadelle, les Dunes sans dunes | vue du ciel et texte de l'épreuve | décor des circuits | corrigé ([DECORS.md](DECORS.md)), avec les autres noms qui mentaient |
| 16 | Ville de nuit et Docks : le milieu du circuit est un vide gris | vue du ciel | décor des circuits | corrigé, vu du ciel et de la piste |
| 17 | Aucun panneau de distance avant les freinages | images et recherche dans le code | décor des circuits | corrigé : 200, 150, 100 et 50 m |
| 18 | Bandes sombres d'asphalte peintes sur la terre (rx5) et sur le béton (clairvent), qui s'arrêtent net | images | décor des circuits | corrigé, sur tous les circuits mixtes |
| 19 | Mêmes spectateurs en blocs et ligne de départ semblable d'un circuit à l'autre | images | décor des circuits | corrigé : dix tenues, quatre portiques, trois tribunes |
| 20 | Croisement du Huit : des objets posés au niveau de la piste, vers 616 m | mesure seule, pas regardé | décor des circuits | regardé : rien sur la piste au croisement |
| 21 | Au niveau graphique « Bas », toutes les tribunes sont vides, en course comme en rediffusion ; le public apparaît à partir de « Moyen » | mêmes vues à quatre niveaux | décor des circuits | corrigé : public peint en Bas |
| 22 | La « Ville de nuit », annoncée « Rues éclairées », a la piste la plus sombre des sept circuits de nuit regardés : 19 sur 255 devant la voiture, contre 44 en pleine campagne (Collines) et 97 au Môle | luminosité d'une image par circuit | décor des circuits | corrigé : 59 avant, 75 après, moyenne de 8 points du tour |
| 23 | Rediffusion : la vue « Hélico », prise aussi par « Auto », est si haute que les voitures sont minuscules ; aucune vue embarquée | images, GT et stock-car | rediffusions | fait : voiture deux à trois fois plus grande, vue « Embarquée » ajoutée ([REDIFFUSIONS.md](REDIFFUSIONS.md)) |
| 24 | Rediffusion au téléphone : boutons de 25 à 29 px de haut | mesure en 844 × 390 | menus et pause | fait : 42 px mesurés |

Contrôlé sans défaut : hors des 7 circuits du n° 1, la route est dégagée au milieu et près des deux bords ; à l'arrêt, les 25 voitures touchent le sol à quelques centimètres près (l'épave de derby s'enfonce de 7 cm).

Regardé ensuite, le même soir : sons (`tools/audit/son.js`, parties A à E), jeu en ligne (`en-ligne.js`, comptes, amis, classements, course à trois) et récit de carrière (`recit.js`, 24 scènes de l'acte 1 sur 24 vues) passent tous ; pas de défaut trouvé. Les n° 10, 11 et 18 ont été revus aux niveaux Bas, Moyen, Très haut et Hyper : ils ne dépendent pas du niveau graphique.

### Limites

- Pas de vrai test à l'aveugle : les exemples de la personne étaient connus avant de chercher. Les n° 1, 4, 5, 8, 10, 11 et 15 à 18 ne figuraient dans aucun de ses messages du 26 décembre au soir ni dans les listes ci-dessus.
- Pas regardé : toutes les époques de stock-car et de rallycross, et les 79 circuits un par un de nuit et sous la pluie (12 vues seulement). Les sons ont été mesurés, pas écoutés. Le jeu en ligne a tourné contre le faux serveur, pas entre de vrais appareils.
- Les menus ont été peu examinés, car un autre fil les refait entièrement. Ils sont à regarder après.

## Vérification finale des demandes du 26 décembre (27 décembre 2026)

Chaque demande des deux messages rejouée comme un joueur, ordinateur (1280 × 720) et téléphone (844 × 390), sauvegarde vide comprise.

| Demande | Vu dans le jeu | Corrigé ici |
|---|---|---|
| Bosses | aucun circuit goudronné, 79 mesurés | — |
| Voiture qui se penche en montée | 79 circuits mesurés | — |
| Hypercars | neuf voitures, quatre époques | — |
| « Code-barres » | absent en terre et en rallycross | points noirs sur la piste et l'herbe en Hyper et Hyper Max (voir dessous) |
| Mécanicien | pistolet sur l'écrou, tuyau branché | — |
| Carrière demandée deux fois | un seul écran de création | la carte « Récit » vide et la ligne « Licence : aucune » ont disparu |
| Sponsors | logos partout, contrats | offres côte à côte, avec le contrat qu'elles remplacent |
| Temps qui passe, pièces, argent | jours, dates, page Mon argent | solde lisible devant les panneaux du garage |
| Menu rapide | cinq pages, clavier et doigt | fenêtre d'arrêt et place à la sortie tout en haut (il fallait défiler, même sur ordinateur) ; plans en toutes lettres |
| Pause, glissement du doigt | cinq directions | — |
| Schéma des dégâts | 25 véhicules, 25 dessins | — |
| Arrêt par le menu seulement, ZQSD | oui | — |
| Nouvelle analyse | — | panneau « STANDS » lu à l'envers sur tous les circuits ; brin d'herbe géant collé à la caméra ; condition des catégories fermées absente au téléphone |

**Points noirs.** Ils étaient sur la première image envoyée par la personne, et personne ne les avait relevés. Le relief fin du sol (`RELIEF`, `js/04d-look.js`)
dérivait un bruit en marches d'escalier : chaque bord de case donnait un pixel noir. Seulement aux deux plus hauts niveaux, que les images d'essai n'utilisaient pas.
Leçons : regarder toute l'image envoyée, pas seulement ce que le message nomme ; faire au moins une image au niveau 7 (`decor.js --q=7`) ; ne jamais dériver (`dFdx`) un bruit fait avec `floor`.

Pas essayé sur un vrai téléphone.

## Septième recherche (27 décembre 2026) : ce qui reste après une action

### Pourquoi les recherches d'avant sont passées à côté

- Elles regardaient des images fixes, un objet à la fois, ou le code. Aucune ne regardait la course **après** un flashback, une casse ou un arrêt.
- Un bon nombre de ces défauts ne se voient ni sur une photo ni dans une fonction : la valeur est juste, mais elle appartient à un instant effacé.
- Les bancs vérifiaient que l'action marche (« le flashback s'ouvre »), pas que tout le reste est revenu en place.

### La méthode

1. Courir deux fois la même course, au hasard près : une fois avec l'action, une fois sans. Comparer tout l'état du jeu (environ 16 000 valeurs, y compris les variables cachées dans les modules). Ce qui diffère est resté derrière l'action.
2. Surveiller chaque pas de la course pendant l'action : hauteur, place, distance, caméra, voitures invisibles, places en double.
3. Enchaîner des actions tirées au hasard (choc, tonneau, tête-à-queue, replacement, flashback, stand, pause, photo, ralenti, drapeau rouge, pluie, crevaison, caméras), puis relancer la course et la comparer à une course neuve.
4. Regarder en images, en Hyper Max, l'instant d'avant, l'instant d'après, une seconde et quatre secondes plus tard.

Couvert : GT, Grand Prix, stock-car, rallycross, camions, endurance, hypercars, monoplaces ovales, karting, camions monstres, midgets, tondeuses, derby, drift, Formule électrique ; Élimination, Duels et Kart fun ; circuits plats, à montées et à sauts ; vue de derrière et embarquée ; écran de téléphone.

### Ce qu'elle a trouvé

| Défaut | Cause | État |
|---|---|---|
| Une voiture qui casse **après** l'arrivée perd sa place : le vainqueur passait dernier, avec « ABANDON » à la place de sa victoire. Pareil pour les adversaires, avec leurs points de carrière | « hors course » passait avant « arrivée » dans le classement | corrigé : `car.hs` (hors service après l'arrivée), `Game.updateRanking` |
| Une épave repart seule en marche arrière, jusqu'à 25 km/h | le frein d'une épave devenait la marche arrière une fois à l'arrêt | corrigé : `stepCar` |
| Flashback pendant ou après un arrêt au stand : chrono figé puis négatif (« −2,9 s ») | l'habillage télé gardait l'heure effacée | corrigé : `Tele.fbState` |
| Flashback après un choc : le schéma des dégâts clignote pour un dégât effacé, et l'ingénieur ne prévient plus si le choc se reproduit | mémoire du schéma jamais remontée | corrigé : `CarMap.fbState` |
| Flashback : le message « gros choc » ou « la pluie arrive » reste affiché, puis la radio se tait plus longtemps que prévu | mémoire de la radio jamais remontée | corrigé : `Chatter.fbState`, `Radio.fbState` |
| Repère DRS / BOOST encore allumé pendant les résultats | aucun test de fin de course | corrigé |
| Drapeau rouge sur un circuit à sauts : 21 adversaires montent jusqu'à 18 m. Réception de saut interrompue : caisse enfoncée de 10 cm pour le reste de la course | vitesse verticale calculée à travers un déplacement | corrigé avec la hauteur du flashback, voir [FLASHBACK.md](FLASHBACK.md) |

### Règle pour la suite

Un module qui garde dans une variable cachée une heure (`G.time`, `Chatter.state.t`) ou un « déjà dit » doit donner `fbState()` et `fbSet()`, et entrer dans la liste `MODS` de `15zzl-flashback.js`. Banc : `node tools/harness/enchainements.js` (9 contrôles échouent sur le jeu d'avant).

### Suite : écran partagé et course en ligne

Même méthode, le même jour. Écran partagé : deux et trois joueurs en GT, stock-car, drift, derby, Formule électrique et rallycross. En ligne : deux navigateurs dans le même salon (serveur simulé), avec arrêt, replacement, tonneau, choc entre joueurs, casse, pause, réglages, onglet caché, abandon, retour au menu, page fermée, liaison perdue, rediffusion, revanche ; GT, stock-car, rallycross, Formule électrique, karting, derby et drift.

| Défaut | Cause | État |
|---|---|---|
| **Écran partagé** : l'arrivée, la casse ou la panne du joueur 1 arrêtait la course de tout le monde | la fin de course ne regardait que `Game.player` | corrigé : `Duo.endCheck`, chacun finit sa course |
| Un joueur à l'arrêt une demi-minute voyait sa voiture enlevée comme celle d'un adversaire en panne | commissaires et neutralisation ne connaissaient qu'un humain | corrigé : `Game.human(c)` ; après une minute sans bouger, elle est retirée |
| Drapeau rouge pendant un arrêt au stand : le joueur ne retrouvait jamais le volant (aussi en course seul) et pouvait gagner un tour | `redFlagResume` effaçait l'arrêt sans rendre la conduite | corrigé : `Game.leavePit` |
| Drift : les joueurs 2 à 4 marquaient 0 point ; derby : la course finissait avec le joueur 1 | seuls les IA et le joueur 1 comptaient | corrigé |
| Le joueur 2 coincé ne pouvait pas se replacer | touche prévue pour le joueur 1 seulement | ajouté : « . » ou Suppr (J2), O (J3), « . » du pavé (J4), bouton Vue (manette) |
| Résultats : « ABANDON » alors que le joueur 2 gagne ; étiquettes des joueurs par-dessus le tableau ; messages sur les voitures ; annonce de touches fausse à deux ; flammes et fumées deux fois trop grosses | écrans faits pour une seule vue | corrigé |
| **En ligne** : l'hôte qui rentrait au menu n'arrêtait pas la course ; ses invités restaient seuls au milieu de voitures figées, sans fin | le jeu refaisait la course avant d'envoyer l'arrêt | corrigé : `Game.goHome` |
| L'hôte arrivé qui ouvrait une rediffusion (ou un ralenti) figeait les voitures de l'IA sur la piste des autres | la rediffusion arrête la simulation | corrigé : elle s'ouvre quand tout le monde est arrivé |
| L'hôte arrêtait tout au premier virage : victoire et trophée quand même | le bilan ne regardait pas la distance | corrigé : avant la moitié, la course ne compte pas (`race.cut`) |
| Derrière les résultats, la voiture de celui qui était retourné au salon restait figée | plus aucune position reçue | corrigé : `NetRace.adopt`, l'IA la reprend |
| Course finie pendant la pause : menu pause par-dessus les résultats | la course en ligne ne s'arrête pas en pause | corrigé |
| **Derby** (aussi en course seul) : passer devant l'emplacement des stands prenait le volant au joueur | l'arène a les repères de stands d'un ovale | corrigé : pas de stands en derby |

Bancs : `enchainements.js` (partie 5) et `arrivees-en-ligne.js --only=F` ; neuf de ces contrôles échouent sur le jeu d'avant.

Resté tel quel : à l'écran partagé, « Abandonner » dans le menu pause arrête la course pour tous. Après un onglet caché en ligne, le jeu reste en pause (l'IA conduit) jusqu'à « Reprendre ».

Pas couvert : vrai téléphone ; vraie liaison internet (serveur simulé).
