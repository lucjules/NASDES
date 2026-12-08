# OVALIA — course sur ovale en 3D (ex-NASDES)

Jeu de course sur ovale (style NASCAR), jouable au clavier, à la manette, au volant, au tactile — sur **téléphone et PC**. **Aucun build, aucun serveur, aucune dépendance en ligne** : Three.js r187 est inclus (`vendor/`, regroupé en script classique), les sons et la musique sont générés par WebAudio, les formes et textures par le code. Installable comme application (**PWA**) et jouable **hors ligne**. Interface en **français et anglais**.

> Le nom « OVALIA » doit être vérifié (disponibilité / marque) avant publication — voir [`docs/PUBLIER.md`](docs/PUBLIER.md).

## Lancer
- **En local** : ouvre `index.html` dans un navigateur récent (ça marche aussi depuis le disque, sans serveur).
- **En ligne gratuitement** : voir [`docs/PUBLIER.md`](docs/PUBLIER.md) (GitHub Pages, Netlify, itch.io…). Servi en HTTPS, le jeu s'installe sur l'écran d'accueil et fonctionne hors ligne.
- L'accueil a **quatre portes** : **Histoire**, **Course rapide**, **Éditeur**, **Réglages**. Les carrières sont dans **Histoire** (bouton **Saison personnalisée**). Entrée reprend la dernière partie.
- Au **premier lancement**, un **tutoriel guidé** (5 étapes, ~2 minutes) est proposé ; il se rejoue depuis **Réglages → Général**.

## Commandes
| | Clavier (remappable) | Manette / volant | Tactile |
|---|---|---|---|
| Gaz · frein / marche arrière | `↑` `Z` `W` · `↓` `S` `Espace` | RT / A · LT / B | pédales GAZ · FREIN |
| Direction | `←` `→` · `Q` `D` · `A` `D` | stick gauche / volant | volant virtuel, flèches, ou **inclinaison du téléphone** (expérimental) |
| Stands · limiteur dans la voie | `E` | Y | bouton STANDS |
| Rapport + / − (boîte manuelle) | `F` `Maj` · `V` `Ctrl` | croix haut / bas | boutons + − |
| Caméra · rétroviseur | `C` · `M` | RB · Retour | — |
| Replacer · pause | `R` · `P` `Échap` | LB · Start | — |

Toutes les touches se remappent dans **Réglages → Commandes → Calibrage** ; sensibilité, zone morte, retour au centre, taille et visibilité des commandes, gaucher, taille de l'affichage y sont réglables avec un test en direct. Volants de jeu : l'axe de direction et les pédales se calibrent d'un geste. **À deux** (écran partagé) : le joueur 1 garde `ZQSD`/`WASD`, le joueur 2 prend les **flèches** ou la **2e manette**.

## Le jeu
### Conduite
- **Deux modes** : **Arcade** (doux, ni carburant ni température) et **Simulation** (carburant et masse, gommes, température et pression, aéro, vent, pluie).
- **Direction plus lourde, avec inertie** ; les **glisses se rattrapent en contre-braquant**.
- **Sensation de vitesse** renforcée (lignes de vitesse sur les bords, vibrations, champ de vision) **sans** changer la vitesse réelle.
- **Aspiration plus forte**, **trains de voitures** plus rapides qu'une voiture seule, **poussette** (pare-chocs contre pare-chocs).
- **Boîte automatique** ou **manuelle** (4 rapports, rupteur, temps de passage).
- **Pannes** : crevaisons, surchauffe, casse moteur. **Dégâts** : aileron, becquet et rétroviseurs qui se détachent (débris sur la piste), **tonneaux et envols** dans les gros chocs.

### Règles de course
- **Qualifications sur un tour** (option) avant chaque course.
- **Départs selon la série** : départ arrêté aux **5 feux rouges** (extinction au hasard) en Grand Prix, GT, prototypes, Formule E et rallycross ; **départ lancé** derrière la voiture de sécurité sur les ovales ; karting **en file indienne** ; tondeuses, derby et camions monstres **au drapeau**.
- **Incidents réalistes** : un accident crée une zone de **drapeau jaune local** (on ralentit et on ne double pas à cet endroit seulement), avec des **commissaires** à pied qui ramassent les débris et font enlever les voitures. Karting et catégories de fête : jaune local seulement. Circuits routiers : jaune local, puis **voiture de sécurité virtuelle** si une voiture reste arrêtée sur la piste, **vraie voiture de sécurité** pour un gros accident. Ovales : neutralisation avec la voiture de sécurité, comme en vrai.
- **Voiture de sécurité** sous drapeau jaune, **relance en double file** ; **manches avec points** (stages) et **prolongation** (pas d'arrivée sous drapeau jaune : 2 tours en vert, jusqu'à 3 tentatives) pour les stock-cars.
- **Dépasser sous drapeau jaune** : il faut rendre la place en 6 s, sauf si la voiture doublée est accidentée, arrêtée, au ralenti, hors de la piste ou rentre aux stands.
- **Direction de course** : pénalités (vitesse dans la voie des stands, dépassement sous la ligne jaune ou sous drapeau jaune, contact dangereux) à purger aux stands dans les 3 tours.
- **Stands pilotés** : entrée, **limiteur**, arrêt dans ta boîte, sortie — avec un **mini-jeu de l'équipe** (bons timings = arrêt plus court). Le **pilote automatique** des stands reste disponible en aide.
- **Stands adaptés** à chaque catégorie et chaque circuit (garages, stands de ville, d'ovale, de karting, atelier des tondeuses, parcs du derby et des monstres) : largeur de voie, nombre de mécaniciens, matériel et limiteur propres à chacun ; une boîte par voiture quand la place le permet, sinon une zone commune (on attend son tour). Ta boîte est aux couleurs de ta voiture, avec une flèche et un repère lumineux au sol.
- **Protections solides** : murs de béton, murs absorbants des ovales, rails, **murs de pneus** (karting, virages serrés), **bottes de paille** (pelouse) ; les pneus et la paille absorbent le choc (moins de dégâts), les **cônes** se renversent.
- **Taille du plateau selon le circuit** (16 à 30 voitures) ; **durée** en minutes ou en **% de la distance réelle** (5 % à 100 %).

### Adversaires
- **IA plus combative** : bagarres et défense de position, **coéquipiers qui s'entraident**, **stratégies de stands variées** (économie de carburant…), moins d'erreurs absurdes.
- **Difficulté réglable de 0 à 100**. **Rival** plus présent ; **rancunes** qui durent, la direction de course veille.

### Circuits et catégories
- **20 circuits** : short track, ovale moyen, superspeedway, roval, terre battue, tri-ovale, circuit en 8 (avec croisement), circuit routier ; et depuis OVALIA 2 **Vallon** (routier en collines), **Ovale sous projecteurs**, **Terre longue**, **Ville de nuit** (entre les murs, néons), **Super-ovale géant**, **Trombone**, **Corniche** (bord de mer), **Vieux béton** (bosselé), plus 4 variantes (roval intérieur, routier court, routier long, ovale moyen avec chicane).
- **OVALIA 3 · 8 nouveaux lieux** (noms et tracés inventés) : **Col des Aiguilles** (col de montagne, épingles, 35 m de dénivelé, sommets enneigés), **Quartier des Halles** (rues de centre-ville de jour, vitrines, chicane), **Cuvette de Granit** (ovale court incliné à 30°, le dévers plaque la voiture), **Lac Gelé** (course sur glace, neige qui tombe), **Viaduc des Gorges** (deux tunnels sombres et un viaduc au-dessus d'une rivière), **Mirage** (désert, mesas, très longue ligne droite), **Forêt des Brumes** (route étroite sous les arbres), **Docks du Levant** (port industriel, conteneurs, portiques, navires). Sol en relief autour de la piste, décor allégé en Bas, rien en Ultra bas, petits détails en plus en Hyper Max.
- **OVALIA 3 · 10 lieux de plus** (noms et tracés inventés, inspirés de lieux célèbres sans les copier) : **Port-Azur** (ville au bord de la mer, colline avec casino, épingle, tunnel sur le front de mer, yachts au quai), **Boucle Sauvage** (5,2 km en forêt, crêtes où l'on décolle, virage relevé, campings de spectateurs), **Circuit des Peupliers** (6 km de lignes droites bordées de peupliers coupées de chicanes, champs, passerelle, grande roue), **Quadrilatère** (ovale rectangulaire plat de 4 km, bande de briques sur la ligne), **Mont-Belvédère** (montée de 46 m, sommet sinueux, longue descente). Et des lieux propres à une discipline : **Kartodrome des Tilleuls** (karting), **Carrière de Roche-Grise** (rallycross : terre et asphalte, saut, tour joker), **Arène du Môle** (drift de nuit), **Arène de la Ferraille** (derby dans une casse), **Stade des Titans** (camions monstres, deux **vrais sauts** par tour : la voiture quitte le sol, vole et retombe).
- **OVALIA 3 · interface et commandes** : **HUD à ta façon** (RÉGLAGES › Affichage › Disposition) avec 5 préréglages (Classique, Essentiel, Minimal, Télé, Complet) et un éditeur : chaque élément se déplace au doigt ou à la souris, se masque et change de taille ; **commandes tactiles déplaçables** (direction, stands, rapports, frein, gaz) et nouvelle direction **Glissière**, rotation du volant tactile réglable ; **vibrations par type** (chocs, vibreurs, sauts, rapports et rupteur, drapeaux), sur téléphone et manette ; **télémétrie** après la course (vitesse, écart cumulé, gaz / frein / rapport, carte des gains et pertes, secteurs, comparaison avec le tour précédent, ton meilleur tour ou le record de la course) ; **radio musicale** : 6 styles générés dans le jeu (synthwave, rock, électro, funk, lo-fi, country), 6 stations + Mélange, titre affiché en course, touche **N** pour changer.
- **OVALIA 3 · carrière, 2e époque** : **mercato vivant** (rumeurs à mi-saison, puis transferts de fin de saison : les meilleurs pilotes des petites écuries partent vers les grosses, le rival te suit ; QG › Classements › Mercato) ; **arbre technologique par catégorie** (moteur, aéro, châssis, stands, puis une pièce signature propre à la famille de la catégorie) avec un **budget technique plafonné** par saison (QG › Équipe › Technique) ; **série parallèle** : 5 manches dans une 2e catégorie pendant la saison, avec la bonne licence, primes et titre à part ; **réseau social** fictif (fans, presse, piques du rival, une publication par manche, parfois virale) et **conférences de presse** (ouverture, mi-saison, finale ; réponses modestes, ambitieuses ou esquives) ; **carrières de 20 saisons et plus** : forme physique qui baisse après 32 ans (préparation physique), **relève** (un jeune reprend le volant, l'ancien entre au Hall of Fame, la dynastie est gardée) ; **mode manager seul** (à la création de la carrière ou à la retraite) : un pilote engagé conduit, tu choisis la consigne (Attaque, Normal, Préservation), tu regardes la course ×1, ×2, ×4 ou tu la simules jusqu'à l'arrivée, et tu recrutes entre les saisons ; **rival et sponsors propres à la catégorie** (ovale, terre, circuit, karting, drift) ; **33 trophées de plus** (59 en tout) et une **vitrine** par familles et raretés, avec les titres de la carrière.
- **OVALIA 3 · modes de jeu** (Course rapide, 3 onglets de plus) : **écran partagé à 3 ou 4 joueurs** sur PC (à 3 : un en haut, deux en bas ; à 4 : quatre quarts ; joueur 2 aux flèches, joueur 3 à I J K L, joueur 4 au pavé numérique, ou une manette chacun) ; **championnat sur mesure** (catégorie, jusqu'à 12 circuits dans l'ordre choisi, durée, niveau, météo, règles et aides, trois barèmes de points ; classement entre les manches, sans rattrapage) ; **défis de la semaine** (trois épreuves tirées de la semaine, les mêmes pour tout le monde : un chrono, une course à objectif, une course à contrainte comme la voiture abîmée ou l'orage de nuit ; médailles et trophée pour l'or aux trois) ; **fantômes partagés par code** (le record d'un circuit tient dans un code texte à copier-coller ; on court ensuite contre le fantôme reçu, jusqu'à 6 gardés) ; **mode histoire** en 8 chapitres, du kart de location à la finale, avec récits, objectifs et un rival, Téo Brandt ; **6 trophées de plus** (65 en tout). Corrigés au passage : les records du contre-la-montre et les médailles sur les circuits aux noms longs (corniche, kart1…) n'étaient pas gardés au rechargement, et après un contre-la-montre le défi du jour plaçait le joueur en tête de grille.
- **OVALIA 3 · éditeur de circuits** (Course rapide › **Éditeur**) : dessine **tes propres circuits** (12 au plus) en assemblant des **droites** et des **virages** (gauche, droite, chicane, épingle ; longueur, angle et rayon réglables au pas, déplacement et inversion des pièces). La boucle se **ferme toute seule** (deux arcs et une droite calculés pour revenir exactement sur la ligne de départ) et le jeu **refuse un tracé qui se touche ou se croise**, en disant quoi corriger. Au choix : largeur de piste (10 à 24 m), **décor** (campagne, collines, bord de mer, montagne, désert, forêt, neige, ville, port, parc de karting), **revêtement** (asphalte, terre, glace), bordures larges ou serrées et **relief** (plat, léger, vallonné, montagneux, avec un nouveau tirage possible). Annulation (30 pas), duplication, **ESSAYER** (contre-la-montre immédiat, retour à l'éditeur ensuite), **partage par un code texte** (`OVT1.…`, une soixantaine de caractères à copier-coller, contrôlé à l'import) ; les circuits servent ensuite en **course rapide, à deux, en contre-la-montre et en championnat sur mesure** (bouton « Championnat avec mes circuits »). Le temps de référence affiché est estimé par un modèle de tour calé sur des tours d'IA (entre 0,94 et 1,01 du temps d'un tour d'IA sur les 4 modèles et les 10 décors testés) ; pas de médaille ni de trophée de collection sur ces circuits, et ils n'entrent pas dans les tirages au sort du défi du jour, des coupes et de la semaine. **3 trophées de plus** (68 en tout).
- **OVALIA 5 · ponts** : un circuit peut **passer au-dessus de lui-même**. Nouveau circuit **Saut-de-Mouton** (routier en collines, 8 avec un pont : une branche monte sur un tablier à 8 m, l'autre passe dessous, culées, garde-corps, ombre du tablier). Dans l'**éditeur**, un tracé en **8** est maintenant accepté : le croisement devient un pont (angle de 30° au moins, rampes calculées) et la branche la plus loin des stands passe dessus.
- **Relief doux et bosses** sur certains circuits (la ligne des stands et les super-ovales restent plats) : la gravité joue dans les pentes, les bosses secouent la voiture. **Décor propre à chaque lieu**.
- **9 catégories**, chacune sur ses propres circuits : **Late models**, **Stock-car** (ouvertes au départ), **Modifieds** (terre), **Camions**, **Anciennes**, **Sprint cars**, **GT**, **Monoplaces ovales**, **Hypercars** — chacune avec sa silhouette.

### Carrière
- **Une carrière par catégorie**, autant que tu veux. À la création : **catégorie** (les verrouillées gardent leur cadenas avec la condition et ta progression ; un déblocage vaut pour toutes les carrières), **pilote**, **niveau des adversaires 0–100** (modifiable entre deux courses : plus dur, plus de gains), **longueur de saison** (courte, normale, longue), **durée des courses**, **règles** (réalistes, simplifiées ou sur mesure), dégâts et mode de conduite.
- **3 divisions par catégorie** (Régionale, Nationale, Élite) avec montée et descente ; **calendrier propre** à chaque catégorie (sur ses circuits, finale à la fin) ; **argent à l'échelle** de la catégorie.
- **Dépenses** à chaque course : inscription, pneus et pièces, réparations. **Pas de faillite** : sans argent, des améliorations sont revendues à moitié prix ; une dette en fin de saison empêche de monter ou fait descendre.
- **3 modèles de voiture** par catégorie (Standard, Agile, Puissante), les deux derniers à débloquer ; fournis par l'écurie sous contrat, à acheter quand tu es propriétaire ; **améliorations propres à chaque voiture**.
- **QG en onglets** : Prochaine course (le week-end : essais libres, réglages, gommes, qualifications selon les règles, aides et niveau pour cette course), Voiture, Équipe et sponsors, Pilote, Messages, Classements.
- **Vie de carrière** : **école de pilotage et licences C, B, A** propres à chaque carrière ; **offres d'écuries d'autres catégories** après une bonne saison (licence exigée) ; **épreuves annexes** facultatives toutes les 3 manches (contre-la-montre, départ, grille inversée, scénarios) avec primes ; **coupe d'intersaison** sur invitation ; **objectifs de carrière** ; récits qui citent la catégorie.
- **Phase finale** (en division Élite, à 3 courses de la fin, les 8 premiers sont remis à niveau : 1000 pts + 10 par victoire).
- **Ton pilote** : nom, nationalité, numéro, casque et combinaison ; **compétences** qui progressent avec l'expérience (dépassement, gestion des pneus, relances, pluie, robustesse, économie de carburant).
- **Vie hors piste** : **interviews** (tes réponses changent ta popularité et tes relations), **fans** et produits dérivés, **messagerie**.
- **Sponsor de saison** à choisir + **objectifs par course** ; **garage en arbre** (chaque amélioration a sa contrepartie).
- **Long terme** : **fonder ta propre écurie**, puis **prendre ta retraite** et entrer au **Hall of Fame**. Toujours : divisions, histoire, pilotes à personnalité qui vieillissent, écuries et contrats, palmarès, trophées.

### Course rapide
- Un écran, huit onglets : **Course**, **À deux** (écran partagé, jusqu'à 4 sur PC), **Contre-la-montre**, **Défi du jour**, **Défis de la semaine**, **Championnat**, **Histoire**, **Éditeur**.
- **À armes égales** : tout le monde a la même voiture ; ni argent, ni améliorations, ni contrats — seulement ta livrée. Tu pars **dernier** (ou à la place choisie) et un **léger rattrapage** t'aide quand tu es loin derrière ; il disparaît dans le top 5.
- Sur l'écran : catégorie (les catégories verrouillées gardent leur cadenas), circuit, durée, **niveau des IA de 0 à 100**, place de départ ; **options avancées** : nombre d'adversaires, météo, heure (jour, plein soleil, crépuscule, nuit, couvert), dégâts, arcade/simulation, **règles Simple / Complet / Personnalisé** (qualifications, drapeaux jaunes, manches, stands pilotés, mini-jeu, pénalités, pannes) et **aides pour cette course**.
- **OVALIA 5 · stratégie** (options avancées) : **usure et carburant** Réalistes (les pneus et le plein durent selon la longueur de la course : pas d'arrêt obligé en course courte, 1 à 3 en course longue ; calés automatiquement au 2e tour), Accélérés ou Désactivés ; **gommes au départ** ; **type de départ** (selon la catégorie, arrêté, lancé) ; **combativité des adversaires** (normale, calme, agressive) ; **arrêt obligatoire** (sinon un tour de pénalité). Pas de ravitaillement en Grand Prix, karting et dans les séries qui l'interdisent : on part avec de quoi finir, et on économise le carburant s'il le faut.
- **Plan d'arrêt précis** (pause) : **4, 2 ou 0 pneus**, gomme, carburant **au litre**, **réparations complètes, rapides ou aucune**, appui et pression de −2 à +2, avec la **durée et le coût estimés**. L'équipe des stands est animée : elle attend au muret, cric avant et arrière (la voiture se soulève), changeurs à genoux, roues sorties et posées, ravitailleur et son tuyau, panneau levé au départ.
- La dernière configuration est mémorisée ; jusqu'à 8 **favoris**.
- **Contre-la-montre** : record par circuit et par catégorie, **voiture fantôme** de ton meilleur tour.
- Les défis, scénarios, école de pilotage et coupes restent accessibles depuis l'onglet Défi du jour, en attendant de rejoindre les carrières.

### Interface et accessibilité
- **Flèches de l'observateur** (voiture à gauche / à droite), **delta** au meilleur tour en direct, **état des 4 pneus**, **classement relatif** (2 devant, 2 derrière), aides LÂCHE / FREINE **désactivées par défaut**.
- **Modes daltoniens** (rouge-vert, bleu-jaune), **taille du texte**, **réduction des mouvements**, **jeu à une main**.
- **Menus au clavier** : `Tab` / `Maj+Tab` parcourent les boutons, `Entrée` ou `Espace` les actionnent, un liseré jaune montre le focus (`js/15y-a11y.js`). Les boutons sont décrits pour les lecteurs d'écran (couleurs de la livrée, onglets…). Le zoom par pincement reste volontairement bloqué dans le jeu (commandes tactiles à plusieurs doigts) ; la taille de l'interface et du texte se règle dans **Réglages → Affichage**.

### Graphismes et personnalisation
- **Six niveaux graphiques** : **Auto** (fixé par un test de performance au premier lancement, résolution adaptative), **Bas**, **Moyen**, **Haut**, **Hyper**, **Hyper Max** (sur écran tactile, ces deux derniers se choisissent à la main, sans suréchantillonnage, et Auto ne monte pas plus haut que Haut). Voitures aux **formes arrondies** avec 4 niveaux de détail.
- **Hyper** : post-traitement (étalonnage, vignettage, flou de vitesse, profondeur de champ), foule en 3D, décor dense, ombres du décor, vitres transparentes et pilote casqué, jantes à rayons, disques de frein qui rougissent, salissures. **Hyper Max** : relief généré des surfaces (granulat, fissures), reflets en temps réel (carrosseries, piste mouillée, flaques), suréchantillonnage et anticrénelage, particules doublées.
- **OVALIA 3 · Stands, dégâts et ambiance** : les garages des stands s'animent selon le niveau (rien en Ultra bas, garages vides en Bas, puis 1 à 4 mécaniciens par garage de Moyen à Hyper Max avec outils, pneus, établi, écrans de chronométrage ; en Hyper Max, moteur sur chariot, meuleuse qui fait des étincelles et équipe qui lève les bras quand sa voiture passe). **Dégâts visibles** (à partir de Bas) : pare-chocs qui pendent puis tombent, pneu crevé qui s'affaisse et perd des lambeaux de gomme, jante qui frotte et étincelle, vapeur quand le moteur chauffe. **Salissures et rayures** dès Haut (traces de frottement là où la voiture a touché un mur ou un adversaire). **Hyper Max** : relief des pneus (sculptures) et de la tôle froissée, étincelles lumineuses qui rebondissent (aussi en Hyper, en moins grand nombre).
- **Ambiance** (tous niveaux selon le coût) : aube, jour, plein soleil, fin d'après-midi dorée, crépuscule, nuit, couvert ; ciel qui évolue pendant une longue course (les projecteurs s'allument) ; nuages qui dérivent ; piste qui fonce sous la pluie, gouttes sur la caméra, flaques, trajectoire qui sèche en premier.
- **Éditeur de livrée** : couleurs libres, 9 motifs (dont certains à débloquer), police et couleur du numéro, jantes, aileron, **logos de sponsors** ; caméras poursuite, capot, **cockpit**, **TV**, **hélicoptère**, **rétroviseur**, **replay** et **mode photo**.

### Son
- **Moteur V8** recalculé par catégorie (ralenti, rupteur, pétarades au lever de pied, passages de rapport), **volumes séparés** (moteur, effets, musique, voix), **musique en course** (option).
- **Radio** retravaillée : meilleure voix disponible choisie automatiquement, débit réglable, moins de répétitions, grésillement plus discret ; **commentateurs**.

### Sauvegardes
Un seul joueur, **autant de carrières qu'on veut** (liste avec la catégorie, la saison, la manche et le classement). Réglages, trophées, livrée et **catégories débloquées** sont communs à toutes les carrières. Export / import (texte) dans **Réglages → Général**, tolérance aux données corrompues et au stockage bloqué. Les sauvegardes de la première version d'OVALIA ne sont pas reprises.

## Paramètres d'URL (utiles pour tester)
`?menu=0` démarrer la course directement · `?track=short|inter|…|vallon|city|corniche` (identifiants de `TRACKS`) · `?seed=7` course reproductible · `?debug=1` (ou `F3`) fps · `?fixedres=1` désactive la résolution adaptative · `?touch=1` force l'interface tactile.

## Organisation du code
Scripts classiques (pas de modules, pas de build) chargés dans l'ordre de `index.html` ; ils partagent la portée globale. `sw.js` liste les fichiers mis en cache : **tout nouveau fichier `js/…` doit y être ajouté**.

| Fichier | Rôle |
|---|---|
| `js/00-i18n.js`, `00b-lang-en.js` | traduction : `T('texte français', {params})`, dictionnaire anglais |
| `js/01-config.js` | tout l'équilibrage (`CFG`) : physique, économie, IA, carrière, nom du jeu |
| `js/02-utils.js` | utilitaires, `GeoBuilder` |
| `js/03-track.js` | circuits (segments analytiques, projection monde ↔ piste, croisement du circuit en 8) |
| `js/04-world.js`, `04c-scenery.js`, `04d-look.js`, `04e-gfx.js` | décor fusionné ; décor détaillé ; rendu réaliste (grain, relief, ombres, piste mouillée) ; niveaux graphiques, test de performance, voitures arrondies |
| `js/04b-phys.js` | modes Arcade/Simulation, gommes, carburant, météo, réglages |
| `js/05-car.js`, `05b-mech.js`, `05c-bodies.js`, `05d-livery.js`, `05e-content.js` | voiture et dégâts ; boîte de vitesses, pannes, pièces détachées, tonneaux ; catégories et carrosseries ; éditeur de livrée ; contenu OVALIA 2 (nouveaux circuits, disciplines, silhouettes, relief, décors par lieu) |
| `js/06-fx.js`, `06b-night.js`, `07-pit.js` | effets, nuit et pluie, stands |
| `js/08-input.js`, `09-camera.js`, `09b-replay.js` | commandes, caméras, rétroviseur, replay, mode photo |
| `js/10-ai.js`, `11-assist.js` | adversaires, aides à la conduite |
| `js/12-save.js`, `13-career.js`, `13b-meta.js`, `13c-career2.js`, `13d-cats.js`, `13e-catcareer.js` | sauvegarde (un joueur, liste de carrières), carrière (logique pure), pilotes/écuries/histoire/trophées, ton pilote/fans/interviews/sponsor/Hall of Fame |
| `js/14-sound.js`, `14b-audio2.js` | moteur et mixage ; effets, musique, radio, commentateurs, voix |
| `js/15-game.js`, `15b-meta-ui.js`, `15c-rules.js`, `15d-career-ui.js` | jeu (course, HUD, menus) ; écrans de carrière ; règles (qualifs, voiture de sécurité, manches, pénalités, stands pilotés) ; écrans du pilote |
| `js/15e-modes.js`, `15f-duo.js`, `15g-ui.js`, `15h-menus.js`, `15i-quick.js`, `15j-career3.js`, `15k-careerlife.js`, `15l-ambiance.js` | scénarios, école, défi du jour, coupes ; écran partagé ; tutoriel, HUD avancé, accessibilité ; accueil, liste des carrières, réglages en groupes, vignettes ; écran de course rapide, rattrapage, voiture fantôme ; nouvelle carrière, QG en onglets, voitures, essais libres ; vie de carrière (licences, offres, épreuves annexes, coupe, objectifs) ; ambiance et rendu Hyper (heures, ciel, pluie, post-traitement, foule 3D, reflets) |
| `js/05f-gp.js`, `05g-cats2.js`, `05h-tracks3.js`, `05i-tracks4.js`, `13f-career4.js`, `15m-perf.js` … `15w-modes3.js` | OVALIA 3 : Grand Prix et endurance, nouvelles catégories, 18 circuits de plus ; carrière 2e époque ; performances automatiques, départs et règles par discipline, personnalisation, sauts, HUD et commandes déplaçables, stands et dégâts, modes de jeu (championnat sur mesure, semaine, fantômes, histoire) |
| `js/05j-karts.js` | kartodromes : cinq circuits de karting (Vignes, Plage des Mouettes, Docks de nuit, International de Valmont, glace du Lac Blanc) ; le karting ne court plus que sur des kartodromes |
| `js/05k-circuits5.js` | deux ovales de terre (Terre Rouge, Moissons), deux circuits de rallycross avec tour joker (Pins, Val d'Ombre), calendriers logiques par discipline, finales des ovales courts et des GT |
| `js/15x-editor.js` | éditeur de circuits : pièces, fermeture automatique (Dubins), contrôle des croisements, relief et décors, modèle de tour, enregistrement dans `TRACKS`, écran « Éditeur », code de partage `OVT1.` |
| `js/03b-pits.js`, `04f-pits.js` | stands adaptés : disposition selon la catégorie et la place réelle (voie, boîtes, zone commune), dessin des stands, couleurs de ton équipe, repère de ta boîte |
| `js/04g-barriers.js` | protections solides et leurs matériaux (béton, mur absorbant, rail, pneus, paille), cônes que l'on renverse |
| `js/15z-incidents.js` | incidents : zones de drapeau jaune local, voiture de sécurité virtuelle, commissaires, dépassements sous jaune |
| `js/05l-ponts.js` | ponts : circuit Saut-de-Mouton, tablier, culées, garde-corps, décor relevé autour du pont, voie du dessous dégagée |
| `js/05m-reel.js` | plan 2027 · réalisme : **fiches de réalité** des 21 catégories (vitesse, accélération, freinage, adhérence, masse, taille) et mode de conduite **Réaliste** (les voitures prennent ces valeurs ; le dévers porte la voiture) |
| `js/15zj-strategie.js` | stratégie : usure et carburant à l'échelle de la course (calibrage au 2e tour), pas de ravitaillement selon la série, arrêts et gommes des adversaires, économie de carburant, plan d'arrêt précis du joueur, arrêt obligatoire, type de départ et combativité en course rapide |
| `js/15y-a11y.js` | accès au clavier et aux lecteurs d'écran : `Tab`, `Entrée`/`Espace` sur les boutons des menus, focus visible |
| `fonts/` | polices Barlow et Barlow Condensed (licence OFL), incluses pour fonctionner hors ligne |
| `js/00c-lang-en-2027.js` | traductions anglaises des textes ajoutés par le plan 2027 |
| `js/15zl-accueil.js` | plan 2027 · navigation : porte **Histoire**, hub Histoire, **Saison personnalisée** (les carrières), **Anciens chapitres** |
| `js/15zm-rendu2.js` | plan 2027 · **Rendu 2027** : ciel calculé (nuages, soleil, étoiles, lune), soleil à la hauteur de l'heure, courbe de tons, reflets du vrai ciel, vernis, ombres selon le ciel ; réglage pour revenir à l'ancien rendu |
| `js/15zn-matieres.js` | plan 2027 · **matières** (texture de détail calculée par la carte graphique : asphalte, béton, terre, herbe, sans répétition visible) et **état de la piste** (gomme sur la trajectoire, gravillons à l'extérieur des virages, liés à l'adhérence de toutes les voitures) |
| `js/15zo-karting.js` | plan 2027 · **karting complet** : le kart refait (châssis en tubes, carénages arrondis, moteur, pot, pilote articulé), sa conduite (essieu rigide, roue arrière intérieure qui se lève, freins arrière, poids du pilote), le son du moteur 2 temps, le décor des 7 kartodromes (paddock, tente, tableau des temps, fanions, parents) |
| `js/15zp-histoire-acte1.js` | plan 2027 · **Histoire, acte 1 (données seulement)** : personnages et portraits, lieux, manches, les trois saisons de karting et la coupe sur glace, objectifs selon la difficulté, scènes (cartes, choix, effets), radio, bilans, messages, trophées ; français et anglais écrits ensemble (`HT`) |
| `js/15zq-histoire.js` | plan 2027 · **Histoire : moteur et écrans** : jusqu'à 3 histoires sauvegardées (`box.stories`), création du pilote et difficulté, lecteur de scènes (portraits et décors dessinés, choix, choix minutés), radio en course, prologue (deux courses « hist »), chaque saison jouée comme une carrière de la liste (`storySlot`, `storyKey`) avec sa carte d'objectifs au QG, bilans, saison de rebond, coupe sur glace facultative, gala et « À suivre » |
| `tools/harness/` | banc d'essai sans affichage (captures, courses en pilote automatique, parcours de l'interface, banc de réalité, « même graine = même course », banc de l'histoire) ; voir son README |
| `js/16-main.js`, `17-pwa.js` | démarrage, installation PWA |

`window.NASDES` expose les modules à la console (`NASDES.CFG`, `NASDES.Game`, `NASDES.Rules`, `NASDES.Career2`…).

## Analyse joueur
Voir [`docs/ANALYSE_JOUEUR.md`](docs/ANALYSE_JOUEUR.md) : public visé, sensation de conduite mesurée avec des pilotes simulés, rééquilibrage, aides, carrière.

## Audit
Voir [`docs/AUDIT.md`](docs/AUDIT.md) : audit complet (écrans sur 6 formats, défilement, accessibilité clavier, sécurité, hors ligne, 42 courses et 4 saisons simulées, sauvegardes hostiles), défauts corrigés et constats laissés ouverts.

## Audit joueur
Voir [`docs/AUDIT_JOUEUR.md`](docs/AUDIT_JOUEUR.md) : le jeu joué comme un joueur (accueil, carrière, éditeur de circuits, téléphone, courses), 45 problèmes et leurs corrections (partie 7) avec des images avant / après. Nouveautés venues de cet audit : **éditeur de circuits au dessin** (boucle tracée à la souris ou au doigt puis points déplaçables, rayon et relèvement par virage, objets posés sur la carte et construits en 3D, côté des stands, code `OVT2.`), **première course de carrière sur le circuit le plus facile de la catégorie**, **podium en 3D** après la course (3 premières voitures, confettis), **traces de pneus** et **flammes à l'échappement**, **prix en euros**, commandes compactes sur téléphone tenu à l'horizontale et pause quand on le tourne à la verticale, traduction anglaise complète.

## Audit joueur 2
Voir [`docs/AUDIT_JOUEUR_2.md`](docs/AUDIT_JOUEUR_2.md) : deuxième tour après un problème de départ en Grand Prix (les IA roulaient pendant l'écran de la grille après les qualifications ; corrigé partout, avec deux autres défauts de départ). **Téléphone** : barre **pause / caméra / plein écran** en course, plein écran sur l'accueil et dans la pause, **REPLACER LA VOITURE** dans la pause, témoin DRS, batterie et points de drift collés au compteur, bouton ATTAQUE avec les pédales, radio en haut, pause, course rapide, carrières, podium et résultats remis en ordre sur petit écran. **Hyper et Hyper Max sur téléphone** (au choix, avec un avertissement). **Détails des voitures en Hyper Max** : disques de frein percés et étriers peints, écrou central, bande de couleur de la gomme (monoplaces) ou lettrage sur les pneus, suspensions apparentes, échappements, crochets de remorquage, antenne, diffuseur à ailettes, feu de pluie qui clignote. Les disques qui rougissent au freinage (Hyper) sont enfin visibles.

## Audit 4
Voir [`docs/AUDIT_4.md`](docs/AUDIT_4.md) : audit complet (196 courses, 6 carrières, interface FR/EN sur PC et téléphone, mémoire, éditeur, sauvegardes abîmées, hors ligne, code). Corrigés : les fans et les produits dérivés de carrière qui grimpaient sans limite (plafond doux), une fuite de textures à chaque course, le rétroviseur dessiné dans un cadre caché, le message des stands automatiques, et des textes français restés en mode anglais.

## Audit 5
Voir [`docs/AUDIT_5.md`](docs/AUDIT_5.md) : audit par la simulation (stratégie, réalisme, ce qui manquait). Ajouts : **ponts** (circuit **Saut-de-Mouton**, et les 8 de l'éditeur deviennent des ponts), **stratégie réaliste** (usure et carburant à l'échelle de la course, calés au 2e tour ; pas de ravitaillement en Grand Prix et karting ; les adversaires rentrent dans leur fenêtre d'arrêt, avec le moins d'arrêts possible (leur stratégie choisit le moment), profitent des drapeaux jaunes et choisissent leur gomme ; économie de carburant), **plan d'arrêt précis** (4, 2 ou 0 pneus, litres, réparations complètes, rapides ou aucune, durée et coût estimés), **nouvelles options de course** (usure et carburant, gommes au départ, type de départ, combativité, arrêt obligatoire) et **équipe des stands animée** (cric, roues, tuyau, panneau).

## Audit 6
Voir [`docs/AUDIT_6.md`](docs/AUDIT_6.md) : analyse de **tout** le jeu, sans correction (201 courses simulées, physique mesurée par catégorie, 6 carrières, éditeur, écran partagé, sauvegarde, interface FR/EN sur PC et téléphone, graphismes, son, code). Chaque problème a une gravité et une preuve. Les plus graves : les adversaires qui perdent du poids d'une course à l'autre, les drapeaux jaunes qui prennent jusqu'à 80 % de la course, le talent qui ne compte presque pas, le freinage identique sous la pluie, et les joueurs 2 à 4 de l'écran partagé qui ne peuvent pas s'arrêter aux stands.

## Corrections de l'audit 6
Voir [`docs/CORRECTIONS_6.md`](docs/CORRECTIONS_6.md) : les problèmes de l'audit 6 corrigés par ordre de gravité, chacun vérifié en course, avec les chiffres avant / après. Les principaux :
- **neutralisations** : 58 → 19 sur 41 courses ;
- **gros chocs au 1er tour** : 85 → 22 ;
- **le talent compte** : lien niveau / place de −0,02 à 0,33 ;
- **pénalités pour l'IA** : 0 → 58 ;
- **masse** des adversaires remise à zéro à chaque course ;
- **physique** :
  - freinage selon la pluie, la surface et les pneus ;
  - freiner fort réduit l'adhérence en virage ;
  - appui aérodynamique, dévers sur tous les ovales, pentes ;
- **courses qui se terminent** (temps limite après le vainqueur) ;
- **arrêts aux stands** pour les joueurs 2 à 4 de l'écran partagé ;
- **sauvegarde** avec copie de secours ;
- **Entrée ×2** pour relancer ;
- **vue cockpit** avec volant, mains et tableau de bord visibles ;
- **niveau graphique 1** à 71 500 triangles ;
- **son** : moteur avec effet Doppler pour la voiture la plus proche ;
- **traductions** : 80 doublons retirés.

Le rapport dit aussi ce qui n'est pas corrigé, et pourquoi.

## Audit 7
Voir [`docs/AUDIT_7.md`](docs/AUDIT_7.md) : vérification de tous les petits détails (433 boutons cliqués en français et en anglais, caméras, replay, dégâts, podium, conduite au clavier, règles), puis correction de tout ce qui a été trouvé, avec les chiffres avant / après :
- **numéro et logos** d'une voiture cabossée peints sur la coque : ils suivent la tôle (écart 0,26 m → 0,08 m) ;
- **voitures abîmées visibles sur le podium** (avant, seuls le numéro et les logos flottaient) ;
- **débris** : ils restent sur la piste, **secteur en jaune local** (règles complètes) et **commissaires qui balaient** les morceaux vers le bord, à l'abri du trafic (2,5 m au plus près d'une voiture, contre 0,57 m avant) ;
- **plan d'arrêt dans la pause** : réservoir et place restante affichés, boutons en butée grisés, modifiable pendant l'arrêt ;
- **écran de chargement** dès l'appui sur Jouer (circuit, catégorie, astuce) ; les feux attendent que la course soit affichée ;
- **feux libres** au départ arrêté (option) : un faux départ coûte un passage par les stands ;
- **pas de dépassement sous voiture de sécurité** (aide, activée par défaut) : 148 places échangées sur 4 courses → 0 ;
- **jaune local** : les IA ne se doublent plus dans le secteur ni à son approche (6 dépassements → 0, contacts 38 → 2) ; pour le joueur, plus de faux « rends la place ! » en roulant côte à côte, et sortir du secteur n'efface plus la pénalité ;
- **neutralisations** : un tonneau passe par les zones d'incident (avant : voiture de sécurité à chaque fois, même sur route), les accrochages ne s'additionnent plus pendant le balayage des débris, et la voiture de sécurité rentre dès que la piste est dégagée, sans attendre le retour des commissaires ;
- **régie TV et replay** : la voiture filmée n'est presque plus cachée par le décor (jusqu'à 49 % du temps → 3 % au plus) ;
- **touche R** : une voiture sortie est replacée au bord de la piste, pas en pleine trajectoire, et les autres la traversent pendant 3 s (0 choc sur 24 essais) ; R est refusée dans la voie des stands ;
- **lecteurs d'écran** en anglais : étiquettes des boutons traduites.

Rien de cassé : les 201 courses du jeu rejouées avant et après (règles complètes, IA partout), 0 erreur, autant de voitures à l'arrivée, 13 % de contacts entre voitures en moins.

## OVALIA 2027 · plan d'évolution
Le plan est dans [`docs/plan/`](docs/plan/README.md) ; chaque lot a son rapport dans [`docs/lots/`](docs/lots/) (ce qui a été fait, les chiffres, et ce qui ne l'a pas été, avec la raison).
- **Lot 0 · outillage** ([rapport](docs/lots/L0-outillage.md)) : banc d'essai dans `tools/harness/` (captures et statistiques de rendu par niveau, courses complètes en pilote automatique, parcours de tous les boutons) et mesures de départ.
- **Lot 1 · navigation** ([rapport](docs/lots/L1-navigation.md)) : porte **Histoire** sur l'accueil et son hub ; les carrières y deviennent **Saison personnalisée** (« ne compte pas dans ton histoire », mais une vraie carrière) ; l'ancienne histoire en 8 chapitres devient **Anciens chapitres** dans le hub (elle quitte Course rapide).
- **Lot 2 · réalisme** ([rapport](docs/lots/L2-realisme.md), [banc de réalité](docs/lots/L2-banc-realite.md)) : fiches de réalité des 21 catégories ; troisième mode de conduite **Réaliste** (vitesse, freinage, adhérence et masse de la vraie catégorie pour tout le plateau, le dévers porte la voiture) : 0 catégorie à plus de 10 % de sa fiche (21 sur 21 en Arcade) ; **même graine = même course** (10 sur 10, contre 0 sur 4 avant), ce qui a fait trouver et corriger des IA qui s'usaient de plus en plus vite course après course ; rattrapage de Course rapide coupé par défaut et affiché quand il est actif.
- **Lot 3 · rendu** ([rapport](docs/lots/L3-rendu.md)) : **Rendu 2027** pour tout le jeu, sans fichier à télécharger : vrai ciel (nuages qui dérivent, soleil et halo, étoiles et lune), soleil à la bonne hauteur selon l'heure (ombres longues au crépuscule, lumière de lune la nuit), courbe de tons, reflets du ciel de la manche et vernis sur les carrosseries (Haut et plus), ombrage d'ambiance, halo des lumières et étalonnage par heure (Hyper et plus) ; réglage « Rendu 2027 » pour comparer avec l'ancien ; Ultra bas sous 70 000 triangles partout (piles de pneus des kartings allégées à l'image identique).
- **Lot 4 · matières et état de la piste** ([rapport](docs/lots/L4-matieres.md)) : asphalte à granulats, béton taché, terre en mottes, herbe moins saturée avec plaques sèches et bandes de tonte, relief éclairé en Haut et plus, plus aucun grain « en carrés » ; trajectoire gommée qui fonce au fil des tours et gravillons à l'extérieur des virages, qui changent vraiment l'adhérence (+3 % au plus sur la gomme, −6 % dans les gravillons, la gomme glisse sous la pluie) ; 6 espèces d'arbres au feuillage ombré ; limite herbe / roche naturelle sur les reliefs.
- **Lot 5 · karting complet** ([rapport](docs/lots/L5-karting.md)) : nouveau kart en tubes et carénages arrondis avec moteur, radiateur, pot de détente et pilote articulé (moins de triangles que l'ancien à chaque niveau) ; conduite de kart (l'essieu rigide frotte dans les courbes moyennes, la roue arrière intérieure se lève et se voit au-delà d'environ 1,1 g, les freins arrière seuls font partir l'arrière en courbe, le poids du pilote compte au-delà du lest) ; moteur 2 temps (sifflement, râpe, claquements au lever de pied) ; décor des 7 kartodromes (rambarde des parents, fanions, tableau des temps, tente de départ, paddock de camionnettes et d'auvents, et un décor propre à chacun : vignes, cabines de plage, bureau en conteneurs, portique de départ et podium, chalet).

## État de la vérification
Testé en navigateur sans affichage (Chromium + Playwright, rendu logiciel) : fermeture et projection des 20 circuits, tours d'IA sur les 12 nouveaux (temps de référence calés), rendu comparé image par image entre Three.js r128 et r187, les 6 niveaux graphiques (dont le croisement du 8), courses complètes de l'IA sur tous les circuits et toutes les catégories, boîte manuelle et automatique, pannes et pièces détachées, aspiration (train de 4 voitures ≈ 2 % plus rapide qu'une voiture seule), voiture de sécurité → relance en double file → drapeau vert, manches, prolongation, pénalités, stands pilotés et mini-jeu, qualifications, carrière simulée sur 25 saisons (sauvegarde ≈ 10 Ko), tous les modes (médailles et licences), écran partagé, tutoriel, HUD avancé, accessibilité, livrée, rendu par niveau de qualité, bus de mixage, couverture de l'anglais, hors ligne, menus téléphone.

**Vérifié pour OVALIA 3 · lots 12 et 13** (mêmes outils) : éditeur de circuits — fermeture exacte (erreur de bouclage < 1e-12 m), 450 modifications au hasard sur les 5 modèles sans exception (un circuit n'est inscrit dans le jeu que s'il est valide ; 26 ms au plus par modification), tours d'IA sur les 4 modèles et 10 décors × 3 revêtements × 4 reliefs sans sortie de piste (tour d'IA / temps estimé : 0,94 à 1,01), course, duo, contre-la-montre et championnat sur circuits dessinés, retour à l'éditeur après un essai, code `OVT1.` (aller-retour, codes tronqués ou abîmés refusés), enregistrement et rechargement (championnat en cours, favoris, records), effacement et import d'une sauvegarde piégée (12 circuits au plus, textes et nombres bornés), suppression d'un circuit (records, fantômes, favoris, championnat nettoyés ; refusée si un championnat en cours l'utilise) ; les 41 circuits d'origine donnent des tours d'IA équivalents à ceux de la version précédente (au bruit près : la course contre 29 autres voitures n'est pas strictement reproductible) ; les 21 catégories, le défi du jour, les coupes, la semaine, les 8 chapitres et l'écran partagé à 2, 3 et 4 démarrent sans erreur ; **hors ligne** (service worker actif, 78 fichiers en cache, rechargement et navigation sans réseau, éditeur et contre-la-montre compris).

**Non vérifié** (à tester sur de vrais appareils) : la sensation de conduite à la main, les fps réels (surtout Hyper et Hyper Max, mesurés ici seulement en rendu logiciel ; les seuils du test de performance sont des estimations), l'inclinaison (gyroscope), manettes et volants réels, iOS / Safari, la qualité des voix de synthèse (variable selon le navigateur) et le rendu sonore « à l'oreille », l'équilibrage avec de vrais joueurs (mesuré seulement avec un pilote IA).

**Vérifié pour OVALIA 4 (stands, départs, incidents, protections)** (mêmes outils) : disposition des stands sur les 41 circuits et toutes leurs catégories (aucune voie ni boîte derrière une autre portion de piste) ; simulation « toutes les IA aux stands au même tour » sur 75 combinaisons circuit × type de stands ; arrêt piloté du joueur (limiteur, arrêt aidé dans la boîte, volant rendu, sortie) en garage, ovale, ville, karting, zone commune des tondeuses et camions monstres ; départs par série (feux à extinction au hasard, départ lancé, file indienne du karting sans dépassement, drapeau) ; incidents par série (jaune local, voiture de sécurité virtuelle, voiture de sécurité, commissaires, dépannage, débris ramassés) ; règle des dépassements sous jaune (voiture normale : place à rendre puis pénalité ; voiture lente ou accidentée : autorisé) ; 216 chocs contre les protections sans traversée (pneus et paille : environ 5 % de dégâts contre 13 à 19 % sur du béton) ; cônes renversés puis relevés à la course suivante ; circuits de l'éditeur (stands, départs et protections posés automatiquement).
