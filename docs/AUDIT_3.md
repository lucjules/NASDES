# Troisième audit : tout le jeu passé au simulateur

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


Tu m'as demandé une analyse « extra complète », avec des simulations en masse, pour trouver tout ce qui est illogique, cassé ou pas fun. Tu as donné deux exemples : les **karts qui roulent sur des circuits qui ne sont pas des kartodromes**, et les **dunes du désert dans l'éditeur de circuits**.

Voici ce que j'ai fait :

- **254 courses complètes simulées** dans le vrai jeu (dans un navigateur, sans affichage, accéléré), pilotées par l'IA du jeu :
  - 194 courses : chaque catégorie sur chacun de ses circuits ;
  - 18 courses sur les nouveaux circuits (karting, terre, rallycross) ;
  - 42 courses de contrôle à la fin, 2 par catégorie, après toutes les corrections.
- Pour chaque course, je relève : erreurs du jeu, voitures détruites, tonneaux, sorties de piste, voitures bloquées, temps au tour, durée de la course, dépassements, changements de leader.
- Le **calendrier réel de chaque catégorie** lu dans le jeu (carrière, finale, course rapide, championnat, défis), et pas seulement dans le code.
- Les **10 décors de l'éditeur** photographiés, en relief plat et en relief vallonné.

Les images sont dans `docs/audit-3/`. À gauche, le jeu avant ; à droite, le jeu après.

---

## 1. Le karting (ton exemple)

**Avant.** Le championnat de karting avait 5 circuits. **3 sur 5 n'étaient pas des kartodromes** :

- le Trombone (un ovale de 1,1 km) ;
- l'Ovale sous projecteurs ;
- le Routier court (un circuit routier de 2 km).

Résultat : de longues lignes droites, aucun virage de kart. C'était pareil en course rapide et en championnat.

**Après.** Le karting n'a plus que des kartodromes : Kart Arena, Tilleuls, et **5 nouveaux circuits** :

| Circuit | Longueur | Décor | Ce qui le distingue |
|---|---|---|---|
| **Kartodrome des Vignes** | 933 m | Parc de karting, collines | Bosses et épingles entre les rangs de vigne |
| **Kart-Plage des Mouettes** | 902 m | Bord de mer | Longue ligne droite, épingle de 9 m |
| **Karting des Docks** | 1 073 m | Port, **de nuit** | Angles droits entre les conteneurs |
| **Circuit International de Valmont** | 1 184 m | Kartodrome | Le grand tracé, courbes rapides |
| **Kart sur glace du Lac Blanc** | 1 032 m | Neige | Sur glace, pneus cloutés, tout en glisse |

- Virages serrés de 9 à 14 m de rayon, pistes de 9 à 11 m de large.
- Pneus empilés en bordure, comme sur un vrai kartodrome.
- Chaque circuit a une épreuve en carrière, avec sa météo et son heure.
- Taille du plateau adaptée à la largeur de la piste : de 16 à 22 karts.

![Les cinq nouveaux kartodromes](audit-3/kartodromes.jpg)

**En simulation**, sur les 7 kartodromes : aucune sortie de piste, aucun tonneau, aucun kart bloqué, de 5 à 12 dépassements par course.

**Les tondeuses à gazon** roulaient aussi sur un ovale goudronné de 1,1 km. Elles ont maintenant la Pelouse du Comté, Kart Arena, les Tilleuls et les Vignes.

---

## 2. Les dunes du désert (ton exemple)

**Avant.** Les « dunes » étaient des ellipses plates à 8 facettes, hautes d'environ 1,7 m et presque enterrées dans le sol. On ne voyait que des **taches pâles** sur un sol plat.

**Après.** De vraies dunes de sable :

- des crêtes en vagues, jusqu'à 9 m de haut ;
- une pente douce face au vent, et une face raide et plus sombre de l'autre côté ;
- elles s'aplatissent près de la piste, sous les tribunes, devant les stands et sous les décors (arche, pompes à pétrole) ;
- les cactus et les rochers sont posés dessus, pas dedans.

C'est valable pour **le décor Désert de l'éditeur** et pour **Mirage**.

![Dunes de l'éditeur avant / après](audit-3/dunes-avant-apres.jpg)

**Même famille de bug :** avec un décor à relief (désert, montagne, forêt) et le réglage de relief « Plat » dans l'éditeur, le sol montait mais **les arbres et les rochers restaient à l'ancienne hauteur** (enterrés ou en l'air). Le décor est maintenant posé sur le sol.

---

## 3. La mer et le port

| Où | Avant | Après |
|---|---|---|
| **Corniche** et décor **Bord de mer** de l'éditeur | **Pas de mer du tout** : la ligne qui l'ajoutait était restée dans un commentaire. | La mer est là. |
| **Docks du Levant** et décor **Port** de l'éditeur | Le quai, long de 2,4 km, était tourné dans le mauvais sens : **il traversait la piste deux fois**. | Le quai longe la mer. |
| Même décor Port | La mer était **sous le sol** : les navires étaient posés sur du béton. | La mer est visible, les navires flottent. |
| Même décor Port, sur un tracé dessiné dans l'éditeur | La place des entrepôts n'était vérifiée **qu'en leur centre** : ils pouvaient toucher la piste. | Entrepôts et conteneurs ne sont posés que si **toute leur surface** est libre. |
| Mer (Corniche, Port, éditeur) | Placée à partir du centre du circuit : un tracé long pouvait **finir dans l'eau**. | Placée au-delà de tout le tracé. |

![Port avant / après](audit-3/port-avant-apres.jpg)

![Mer et Mirage avant / après](audit-3/mer-desert-avant-apres.jpg)

---

## 4. Chaque discipline sur des circuits qui lui ressemblent

Ton exemple des karts n'était pas le seul cas. J'ai lu le calendrier de chaque discipline dans le jeu, puis j'ai fait rouler chaque catégorie sur chacun de ses circuits.

| Discipline | Le problème | Ce que montrait la simulation | Après |
|---|---|---|---|
| **Modifieds (terre)** | 2 ovales goudronnés, le circuit en 8 goudronné et le Lac Gelé : 4 circuits sur 6 n'étaient pas en terre. | Sur glace : 92 sorties de piste par course. | Que de la terre : Terre battue, Terre longue + **2 nouveaux ovales de terre**. |
| **Sprint cars** | Le Stade des Titans (le stade des camions monstres, avec ses sauts) et le Lac Gelé. | Au stade : **10 voitures détruites sur 22**. Sur glace : 188 sorties de piste par course. | Stade et glace retirés, + 2 ovales de terre. |
| **Midgets** | Seulement 2 circuits de terre sur 5, plus le Stade des Titans et ses sauts. | Au stade : les voitures passent plus de 10 % du temps en l'air ; 2 voitures détruites, dont celle du joueur. | Stade retiré, + 2 ovales de terre. |
| **Rallycross** | Deux ovales de terre, le circuit en 8 goudronné, le Lac Gelé : **aucun tour joker**, alors que c'est la règle du rallycross. | | Que des circuits avec tour joker et terre mêlée à l'asphalte : Rallycross Park, Roche-Grise + **2 nouveaux circuits**. |
| **Camions monstres** | Le circuit en 8 goudronné. | | Retiré, + les 2 nouveaux circuits de rallycross (sauts) et le grand ovale de terre. |
| **Anciennes (années 70)** | La Boucle Sauvage, un circuit routier moderne avec des sauts. | **225 sorties de piste par course**, 9 min 22 de course. | Retirée : il reste les ovales. |
| **Camions** | | | + le grand ovale de terre. |
| **Derby** | | | + le petit ovale de terre. |

**Les 4 nouveaux circuits :**

| Circuit | Longueur | Ce qui le distingue |
|---|---|---|
| **Bullring de Terre Rouge** | 646 m | Petit ovale de terre très relevé (14°), de nuit en carrière |
| **Ovale des Moissons** | 1 625 m | Grand ovale de terre entre les champs, ornières |
| **Rallycross des Pins** | 1 150 m | Forêt, collines, terre et asphalte, saut, tour joker |
| **Rallycross du Val d'Ombre** | 988 m | Terre et asphalte, saut, tour joker |

![Les nouveaux circuits de terre et de rallycross](audit-3/terre-rallycross.jpg)

**En simulation**, sur ces 4 circuits, en Modifieds, Sprint cars, Midgets, Camions, Rallycross et Camions monstres :

- aucune voiture détruite (hors derby, où c'est le but) ;
- aucun tonneau ;
- les sauts fonctionnent ;
- de 5 à 21 dépassements par course sur les ovales de terre.

---

## 5. Les finales de carrière

| Catégorie | Avant | Après |
|---|---|---|
| **Late models, Legends, Super-modifieds** | Finale « Grand Prix Final 400 » : le nom du super-ovale, mais courue sur un petit ovale, **à 8 tours : environ 3 minutes, plus courte qu'une course normale**. | **Championnat des Ovales Courts** : au Vieux béton, de nuit, 14 tours (environ 8 minutes). Points ×1,5. |
| **GT** | Finale « Hypercar Grand Final » (celle des Hypercars). | **Finale GT Masters** au Vallon, 9 tours (environ 8 minutes). Points ×1,5. |
| Toutes | Quand la finale changeait de circuit (parce que la catégorie n'y roule pas), elle **gardait son nombre de tours**, même sur un circuit trois fois plus court. | Le nombre de tours est recalculé pour garder la même durée. |

---

## 6. Le temps de référence de chaque catégorie

Chaque circuit a un **temps au tour de référence**. Le jeu s'en sert pour :

- le **nombre de tours** (donc la durée de la course) ;
- les **médailles** du contre-la-montre ;
- les objectifs des **sponsors** ;
- la **consommation d'essence** ;
- les **défis** de la semaine.

**Le problème.** Ce temps était **le même pour toutes les catégories**. Sur un même circuit :

- un kart est **34 % plus lent** qu'une voiture de stock-car : ses courses duraient un tiers de plus que prévu, et la médaille d'or était impossible ;
- une Formule GP est **15 % plus rapide** : ses courses étaient trop courtes et les médailles trop faciles.

**En plus, certains temps de référence étaient faux**, même pour la bonne catégorie :

| Circuit | Temps de référence avant | Temps réel mesuré |
|---|---|---|
| Kart Arena (karts) | 40 s | 29 s |
| Rallycross Park (rallycross) | 44 s | 28 s |
| Ovale sous projecteurs (stock-cars) | 28 s | 21 s |
| Pelouse du Comté (tondeuses) | 22 s | 17 s |

**Après :**

- Chaque catégorie a un **coefficient d'allure**, mesuré en simulation (par exemple : kart ×1,34, tondeuse ×1,78, Formule GP ×0,85).
- Chaque circuit spécialisé (karting, rallycross, drift, stade, arène) a son temps de référence **dans sa propre catégorie**.
- Les temps de référence faux sont recalés sur les temps mesurés.

**Résultat en carrière :** les courses durent maintenant **de 4 à 9 minutes dans toutes les catégories** (réglage « Moyennes »). Deux exceptions voulues :

- le rallycross, de 3 à 4 minutes (des manches courtes, comme en vrai) ;
- la finale d'endurance, environ 19 minutes.

---

## 7. Les faux meilleurs tours après un départ lancé

**Avant.** Avec un départ lancé (derrière la voiture de sécurité), le premier passage sur la ligne arrive après **un bout de tour seulement**. Le jeu le comptait quand même comme un tour complet :

- meilleur tour de **7 secondes** au Circuit des Peupliers (6 km) ;
- records et médailles faussés ;
- consommation d'essence calculée sur ce faux tour.

**Après.** Ce premier bout de tour n'est plus chronométré, et il n'entre plus dans le calcul de l'essence.

---

## 8. Ce que disent les chiffres

| Série | Courses | Erreurs du jeu | Ce qu'on retient |
|---|---|---|---|
| Toutes les catégories × tous leurs circuits (avant les corrections) | 194 | 0 | Les problèmes des parties 4 à 7 ci-dessus. |
| Nouveaux circuits | 18 | 0 | Aucun tonneau, aucune voiture détruite hors derby. |
| Contrôle final, 2 courses par catégorie | 42 | 0 | Voir ci-dessous. |

**Le contrôle final**, après toutes les corrections (42 courses, course rapide avec les règles simples) :

- **42 courses terminées sur 42**, aucune erreur du jeu.
- Les courses durent **de 4 à 7 minutes**. Deux exceptions :
  - le derby, 3 minutes au plus (c'est sa règle) ;
  - une course de Formule électrique arrêtée à 3 minutes, parce que la voiture du joueur (pilotée par l'IA dans mon banc de test) a été détruite.
- **Aucun meilleur tour impossible** : hors derby, le meilleur tour est toujours à moins de 8 % du tour moyen.
- **Aucune voiture bloquée** : le plus long arrêt dure 3 secondes.
- En moyenne, **13 dépassements par course**.
- Les **karts** ne sortent jamais de la piste.
- La casse reste concentrée sur les ovales très rapides sans drapeau jaune : 2 voitures détruites et 3 tonneaux sur le Super-ovale géant (voir la partie 9).

**Après ce contrôle**, j'ai retiré aussi le **Stade des Titans** du calendrier des **Midgets**. Les voitures y passaient plus de 10 % du temps en l'air, et 2 ont été détruites, dont celle du joueur. C'est le même problème que pour les Sprint cars.

---

## 9. Ce que je n'ai pas changé (et pourquoi)

- **Petites sorties de piste des IA.** Sur certains circuits rapides (Boucle Sauvage, Forêt des Brumes, Roval), les IA mettent deux roues dans l'herbe à quelques virages : de 50 à 140 fois par course pour tout le plateau, environ 0,8 seconde à chaque fois. Ce ne sont pas des accidents : la voiture repart tout de suite. Pour les supprimer, il faudrait revoir la trajectoire de l'IA, virage par virage. C'est un gros chantier, avec un vrai risque de casser ce qui marche.
- **Gros accidents sur les ovales très rapides en course rapide.** Avec les règles « simples » (sans drapeau jaune ni voiture de sécurité), un accrochage sur le Superspeedway ou le Tri-ovale peut détruire plusieurs voitures (jusqu'à 9 Indy sur 22). Avec les règles complètes, un drapeau jaune est déclenché et le peloton se regroupe. Je n'ai pas touché à ce choix de règles.
- **Une course de Formule GP qui ne finissait pas.** La voiture du joueur, pilotée par l'IA dans mon banc de test, est restée bloquée en marche arrière. Dans le vrai jeu, tu la replaces (touche R, ou le bouton REPLACER LA VOITURE sur téléphone). Je n'ai pas réussi à reproduire le blocage en 3 essais.

---

## Fichiers modifiés

| Fichier | Contenu |
|---|---|
| `js/05j-karts.js` (nouveau) | Les 5 kartodromes, le calendrier du karting et des tondeuses |
| `js/05k-circuits5.js` (nouveau) | 2 ovales de terre, 2 circuits de rallycross, les calendriers par discipline, les deux nouvelles finales |
| `js/05h-tracks3.js` | Dunes, relief sous les décors, port (quai, mer, entrepôts) |
| `js/05e-content.js` | Mer de la Corniche et du Bord de mer, distance de la mer au tracé |
| `js/15c-rules.js` | Coefficients d'allure par catégorie, temps de référence |
| `js/15-game.js`, `js/15n-race.js` | Le tour partiel après un départ lancé n'est plus chronométré |
| `js/13e-catcareer.js` | Finales et durée des finales déplacées |
| `js/15i-quick.js`, `js/13b-meta.js`, `js/15b-meta-ui.js`, `js/15w-modes3.js`, `js/15j-career3.js`, `js/14b-audio2.js`, `js/15e-modes.js`, `js/15l-ambiance.js` | Utilisent le temps de référence de la catégorie |
| `js/00b-lang-en.js` | Traduction anglaise de tous les nouveaux noms |
| `index.html`, `sw.js`, `README.md` | Les deux nouveaux fichiers sont chargés et mis en cache (version v27) |
