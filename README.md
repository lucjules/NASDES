# OVALIA — course sur ovale en 3D (ex-NASDES)

Jeu de course sur ovale (style NASCAR), jouable au clavier, à la manette, au volant, au tactile — sur **téléphone et PC**. **Aucun build, aucun serveur, aucune dépendance en ligne** : Three.js r187 est inclus (`vendor/`, regroupé en script classique), les sons et la musique sont générés par WebAudio, les formes et textures par le code. Installable comme application (**PWA**) et jouable **hors ligne**. Interface en **français et anglais**.

> Le nom « OVALIA » doit être vérifié (disponibilité / marque) avant publication — voir [`docs/PUBLIER.md`](docs/PUBLIER.md).

## Lancer
- **En local** : ouvre `index.html` dans un navigateur récent (ça marche aussi depuis le disque, sans serveur).
- **En ligne gratuitement** : voir [`docs/PUBLIER.md`](docs/PUBLIER.md) (GitHub Pages, Netlify, itch.io…). Servi en HTTPS, le jeu s'installe sur l'écran d'accueil et fonctionne hors ligne.
- L'accueil a **trois portes** : **Carrières**, **Course rapide**, **Réglages**. Entrée reprend la dernière carrière.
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
- **Voiture de sécurité** sous drapeau jaune, **relance en double file**, **manches avec points** (stages), **prolongation** (pas d'arrivée sous drapeau jaune : 2 tours en vert, jusqu'à 3 tentatives).
- **Direction de course** : pénalités (vitesse dans la voie des stands, dépassement sous la ligne jaune ou sous drapeau jaune, contact dangereux) à purger aux stands dans les 3 tours.
- **Stands pilotés** : entrée, **limiteur**, arrêt dans ta boîte, sortie — avec un **mini-jeu de l'équipe** (bons timings = arrêt plus court). Le **pilote automatique** des stands reste disponible en aide.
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
- La dernière configuration est mémorisée ; jusqu'à 8 **favoris**.
- **Contre-la-montre** : record par circuit et par catégorie, **voiture fantôme** de ton meilleur tour.
- Les défis, scénarios, école de pilotage et coupes restent accessibles depuis l'onglet Défi du jour, en attendant de rejoindre les carrières.

### Interface et accessibilité
- **Flèches de l'observateur** (voiture à gauche / à droite), **delta** au meilleur tour en direct, **état des 4 pneus**, **classement relatif** (2 devant, 2 derrière), aides LÂCHE / FREINE **désactivées par défaut**.
- **Modes daltoniens** (rouge-vert, bleu-jaune), **taille du texte**, **réduction des mouvements**, **jeu à une main**.
- **Menus au clavier** : `Tab` / `Maj+Tab` parcourent les boutons, `Entrée` ou `Espace` les actionnent, un liseré jaune montre le focus (`js/15y-a11y.js`). Les boutons sont décrits pour les lecteurs d'écran (couleurs de la livrée, onglets…). Le zoom par pincement reste volontairement bloqué dans le jeu (commandes tactiles à plusieurs doigts) ; la taille de l'interface et du texte se règle dans **Réglages → Affichage**.

### Graphismes et personnalisation
- **Six niveaux graphiques** : **Auto** (fixé par un test de performance au premier lancement, résolution adaptative), **Bas**, **Moyen**, **Haut**, **Hyper**, **Hyper Max** (ces deux derniers masqués sur écran tactile). Voitures aux **formes arrondies** avec 4 niveaux de détail.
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
| `js/15x-editor.js` | éditeur de circuits : pièces, fermeture automatique (Dubins), contrôle des croisements, relief et décors, modèle de tour, enregistrement dans `TRACKS`, écran « Éditeur », code de partage `OVT1.` |
| `js/15y-a11y.js` | accès au clavier et aux lecteurs d'écran : `Tab`, `Entrée`/`Espace` sur les boutons des menus, focus visible |
| `fonts/` | polices Barlow et Barlow Condensed (licence OFL), incluses pour fonctionner hors ligne |
| `js/16-main.js`, `17-pwa.js` | démarrage, installation PWA |

`window.NASDES` expose les modules à la console (`NASDES.CFG`, `NASDES.Game`, `NASDES.Rules`, `NASDES.Career2`…).

## Analyse joueur
Voir [`docs/ANALYSE_JOUEUR.md`](docs/ANALYSE_JOUEUR.md) : public visé, sensation de conduite mesurée avec des pilotes simulés, rééquilibrage, aides, carrière.

## Audit
Voir [`docs/AUDIT.md`](docs/AUDIT.md) : audit complet (écrans sur 6 formats, défilement, accessibilité clavier, sécurité, hors ligne, 42 courses et 4 saisons simulées, sauvegardes hostiles), défauts corrigés et constats laissés ouverts.

## État de la vérification
Testé en navigateur sans affichage (Chromium + Playwright, rendu logiciel) : fermeture et projection des 20 circuits, tours d'IA sur les 12 nouveaux (temps de référence calés), rendu comparé image par image entre Three.js r128 et r187, les 6 niveaux graphiques (dont le croisement du 8), courses complètes de l'IA sur tous les circuits et toutes les catégories, boîte manuelle et automatique, pannes et pièces détachées, aspiration (train de 4 voitures ≈ 2 % plus rapide qu'une voiture seule), voiture de sécurité → relance en double file → drapeau vert, manches, prolongation, pénalités, stands pilotés et mini-jeu, qualifications, carrière simulée sur 25 saisons (sauvegarde ≈ 10 Ko), tous les modes (médailles et licences), écran partagé, tutoriel, HUD avancé, accessibilité, livrée, rendu par niveau de qualité, bus de mixage, couverture de l'anglais, hors ligne, menus téléphone.

**Vérifié pour OVALIA 3 · lots 12 et 13** (mêmes outils) : éditeur de circuits — fermeture exacte (erreur de bouclage < 1e-12 m), 450 modifications au hasard sur les 5 modèles sans exception (un circuit n'est inscrit dans le jeu que s'il est valide ; 26 ms au plus par modification), tours d'IA sur les 4 modèles et 10 décors × 3 revêtements × 4 reliefs sans sortie de piste (tour d'IA / temps estimé : 0,94 à 1,01), course, duo, contre-la-montre et championnat sur circuits dessinés, retour à l'éditeur après un essai, code `OVT1.` (aller-retour, codes tronqués ou abîmés refusés), enregistrement et rechargement (championnat en cours, favoris, records), effacement et import d'une sauvegarde piégée (12 circuits au plus, textes et nombres bornés), suppression d'un circuit (records, fantômes, favoris, championnat nettoyés ; refusée si un championnat en cours l'utilise) ; les 41 circuits d'origine donnent des tours d'IA équivalents à ceux de la version précédente (au bruit près : la course contre 29 autres voitures n'est pas strictement reproductible) ; les 21 catégories, le défi du jour, les coupes, la semaine, les 8 chapitres et l'écran partagé à 2, 3 et 4 démarrent sans erreur ; **hors ligne** (service worker actif, 78 fichiers en cache, rechargement et navigation sans réseau, éditeur et contre-la-montre compris).

**Non vérifié** (à tester sur de vrais appareils) : la sensation de conduite à la main, les fps réels (surtout Hyper et Hyper Max, mesurés ici seulement en rendu logiciel ; les seuils du test de performance sont des estimations), l'inclinaison (gyroscope), manettes et volants réels, iOS / Safari, la qualité des voix de synthèse (variable selon le navigateur) et le rendu sonore « à l'oreille », l'équilibrage avec de vrais joueurs (mesuré seulement avec un pilote IA).
