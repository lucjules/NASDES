# 04 · Graphismes : moteur, matières, lumière, atelier, contrôle qualité

> Base : README §Graphismes (6 niveaux, Hyper, Hyper Max, voitures arrondies à 4 niveaux de détail, foule 3D, reflets, relief généré, post-traitement), `AUDIT_6.md` §10 (« style très simple, formes à facettes », 71 500 triangles au niveau 1, 317 000 au niveau 4, Auto remonte maintenant), `AUDIT_JOUEUR_2.md` (détails Hyper Max sur les voitures). **Le projet n'importe aujourd'hui aucun modèle ni texture** : tout est généré au chargement.
>
> **Demande du propriétaire** : un rendu **BIEN meilleur pour TOUT** (circuits, voitures, décors, personnages, interface), sans rien fournir.

## 1. Objectif et honnêteté

### 1.1 Ce que je vise
Un rendu de **simulation indépendante haut de gamme dans un navigateur** : lumière physique cohérente, matières qui ne ressemblent plus à du plastique, circuits dont on distingue le revêtement, les joints, la trace de gomme, des voitures aux proportions justes et au détail serré, un horizon crédible, de la pluie, du soir, de la nuit qui font envie.

### 1.2 Ce que je ne promets pas
Un **photoréalisme de jeu à gros budget**. Les modèles de voitures sont **fabriqués par du code**, pas sculptés à la main par une équipe d'artistes. Je les ferai le plus précis possible (fiches de dimensions, détails, itérations visuelles), mais le plafond existe. Il est **bien au-dessus** du niveau actuel (« formes à facettes »).

### 1.3 Comment on saura que c'est « bien meilleur »

Une **grille de qualité visuelle** de 12 critères, notés de 0 à 3 par moi à partir de captures **avant / après**, à angle, heure et circuit identiques :

| # | Critère | 3 = |
|---|---|---|
| 1 | **Lumière** | Direction, couleur et ombres cohérentes avec le ciel ; aucune lumière plate. |
| 2 | **Matière** | La peinture brille, l'asphalte est rugueux, le béton est mat, le métal reflète. |
| 3 | **Répétition** | Aucun motif qui se répète à vue sur la piste ou l'herbe. |
| 4 | **Profondeur** | Ombres de contact, occlusion, brume de distance, perspective atmosphérique. |
| 5 | **Horizon** | Un arrière-plan crédible (montagnes, ville, mer) jusqu'au ciel. |
| 6 | **Proportions** | Chaque voiture reconnaissable dans sa classe, aux dimensions de la fiche. |
| 7 | **Détail proche** | Pneus, jantes, freins, prises d'air, stands, bordures : on ne voit pas de forme vide. |
| 8 | **Mouvement** | Sensation de vitesse, poussière, embruns, fumée, étincelles. |
| 9 | **Météo** | Pluie, mouillé, neige, brouillard : crédibles, pas décoratifs. |
| 10 | **Nuit** | Éclairage artificiel crédible : halos, cônes, flaques de lumière. |
| 11 | **Étalonnage** | Couleurs et contraste agréables ; ni grisaille ni sursaturation. |
| 12 | **Propreté** | Pas d'artefacts : scintillement, crénelage, scintillement d'ombres, apparition brutale. |

| Niveau graphique | Note moyenne cible | Plancher |
|---|---|---|
| Ultra bas | 0,8 | Critères 6 et 12 ≥ 1 |
| Bas | 1,2 | aucun critère à 0 |
| Moyen | 1,5 | aucun critère à 0 |
| Haut | 1,8 | aucun critère < 1 |
| Hyper | 2,2 | aucun critère < 1,5 |
| Hyper Max | **2,5** | **aucun critère < 2** |

La **note de départ** est mesurée au lot 0 sur le jeu actuel. Chaque lot publie ses notes.

## 2. Moteur de rendu v2 (global : touche tout)

### 2.1 Chaîne couleur
- Travail en **espace linéaire**, sortie sRGB correcte (pas de double correction).
- **Courbe de tons** de type cinéma (au choix, ACES ou AgX), avec exposition propre à chaque ambiance.
- **Étalonnage** par ambiance (courbes, saturation, teinte des ombres et des hautes lumières) : une **fiche d'étalonnage** par heure du jour (aube, matin, plein soleil, fin d'après-midi dorée, crépuscule, nuit, couvert, orage).

### 2.2 Ciel et lumière ambiante
| Élément | Je veux |
|---|---|
| **Ciel procédural** | Diffusion atmosphérique calculée (couleur du zénith, de l'horizon, du soleil). Disque solaire et halo ; **lune** et **étoiles** la nuit. |
| **Nuages** | Deux couches : cumulus (bruit éclairé par le soleil, liseré clair) et cirrus. **Dérive**. Couvert = nuages denses, orage = nuages sombres + **éclairs** (flash de lumière ambiante + tonnerre). |
| **Éclairage ambiant** | Le ciel est converti en **lumière d'environnement** (carte d'environnement) : plus de lumière ambiante plate. Rafraîchi **toutes les quelques secondes** pour suivre l'évolution du ciel pendant une course [DOC : ciel qui évolue]. |
| **Soleil** | Lumière directionnelle alignée sur le disque ; **azimut cohérent avec l'orientation du circuit** (une même ligne droite n'est pas toujours à contre-jour). |
| **Ombres** | **Cascades** (3 à 4 zones de netteté selon la distance) qui suivent la caméra ; ombres **douces** ; **ombres de contact** sous les pneus ; voitures qui se font de l'ombre entre elles. Sur téléphone : 1 cascade + ombre portée simple. |
| **Occlusion ambiante** | **Précalculée** (sur voitures, décor, bâtiments) à tous les niveaux ; **en temps réel** (GTAO ou équivalent) à partir de Hyper. |
| **Sondes de lumière** | Le long de chaque circuit, des **sondes** précalculées (éclairement en 9 coefficients) toutes les ~20 m. Elles éclairent correctement les voitures dans un **tunnel**, sous un **pont**, dans l'**ombre d'une tribune**, sous les **projecteurs**. Voir §5.5. |
| **Adaptation de l'œil** | **Auto-exposition** : on entre dans un tunnel (Viaduc des Gorges, Port-Azur), l'image s'assombrit puis s'éclaircit en une seconde. |

### 2.3 Matériaux
- **Matériaux physiques** (métal / rugosité) partout.
- **Peinture de carrosserie** avec **vernis** (reflet net par-dessus un reflet de couleur) et **paillettes** (grain métallique) au niveau Haut et plus.
- **Fibre de carbone** (tissage et reflet allongé), **métal brossé**, **caoutchouc**, **verre teinté**, **plastique** : chacun avec sa rugosité.
- **Détail de matière** : une deuxième texture fine superposée aux textures moyennes pour qu'on voie du grain **de près et de loin**.
- **Pas de motif répété** : les surfaces au sol (asphalte, herbe, terre) sont mélangées avec un **motif de grande échelle** et une **rotation aléatoire** par zone.
- **Relief** : normal maps partout, **relief par parallaxe** sur la piste au niveau Hyper Max.

### 2.4 Réflexions
- **Carte d'environnement du ciel** pour tous.
- **Réflexions locales** [DOC : Hyper Max] sur les voitures proches, et sur la **piste mouillée**.
- **Réflexions d'écran** sur l'asphalte mouillé à Hyper Max (reflets des projecteurs et des voitures).

### 2.5 Post-traitement
| Effet | Niveaux | Remarque |
|---|---|---|
| Étalonnage, vignettage | Hyper+ [DOC] | Étendu à Haut en version légère. |
| **Halo lumineux (bloom)** | Haut+ | Projecteurs, feux, disques de frein, flammes d'échappement. |
| **Flou de vitesse** [DOC] | Hyper+ | Ajout du **flou radial des roues** (rayons qui se fondent). |
| **Profondeur de champ** [DOC] | Hyper+ | En caméra cockpit, replay, photo. |
| **Reflets d'objectif** | Hyper+ | Éclat du soleil, **salissure d'objectif** par la pluie [DOC : gouttes]. |
| **Aberration chromatique légère** | Hyper Max | Très discrète. |
| **Grain de film** | Hyper+ | Très léger, coupé par réduction des mouvements. |
| **Brume de chaleur** | Hyper Max | Au-dessus de l'asphalte chaud, dans les lignes droites. |
| **Anticrénelage** | Tous | Du plus léger (Bas) au **temporel** (Hyper Max). |
| **Accumulation temporelle** | **Photo** | Voir §3. |

### 2.6 Atmosphère
- **Brume en hauteur** et **perspective atmosphérique** (couleur qui bleuit avec la distance).
- **Rayons de lumière** (volumétrique à basse résolution) au soleil bas, dans les tunnels, sous les projecteurs de nuit. Hyper Max.
- **Brouillard** (Forêt des Brumes, Lac Gelé [DOC]) avec densité variable.

### 2.7 Météo visuelle
| Phénomène | Je veux |
|---|---|
| **Pluie** | Traînées de pluie en perspective, **impacts sur le sol**, intensité variable. |
| **Embruns derrière les voitures** | **L'indice visuel le plus fort de la pluie.** Nuage d'eau pulvérisée derrière chaque roue, plus dense plus on va vite et plus on est près d'une autre voiture. |
| **Piste mouillée** | Teinte plus sombre, rugosité plus basse, **flaques** [DOC] aux creux, **reflets**, trajectoire qui sèche d'abord [DOC]. |
| **Gouttes sur la caméra** [DOC] | Conservé, rendu plus net. |
| **Neige / glace** | Flocons, glace brillante, traces de pneus cloutés. |
| **Poussière** | Nuages sur terre et gravier, selon la vitesse et la surface. |
| **Fumée de pneus** | Drift, blocages, départs : épaisseur selon le glissement. |
| **Éclairs** | Orage : flash et ombres nettes une fraction de seconde. |

### 2.8 Carte d'état de la piste
Une texture par circuit, **dans les coordonnées de la piste** (distance le long, position en travers) [DOC : projection monde ↔ piste existe], de 2048 × 64 pixels.

| Canal | Contenu | Effet visuel | Effet physique |
|---|---|---|---|
| R | **Gomme** déposée | La trajectoire s'assombrit | Plus d'adhérence |
| G | **Humidité** | Mouillé, reflets | Moins d'adhérence |
| B | **Gravillons / marbles / poussière** | Grains en bordure de trajectoire | Moins d'adhérence hors trajectoire |
| A | **Marques de pneus, huile, débris** | Traces | Localement glissant |

Mise à jour en direct (peu de pixels), décroissance (le séchage, la dispersion). **Une seule source** pour l'image et la physique.

### 2.9 Terrain et décor
- **Sol en relief** autour de la piste [DOC] avec **mélange de matières** selon la pente et la distance à la piste (herbe tondue → herbe haute → sol de forêt → roche).
- **Végétation** : arbres à **3 niveaux de détail** (proche, moyen, plaque), herbe en plans croisés qui **bougent au vent**, buissons, fleurs. En instances.
- **Horizon** : montagnes, villes, mer, désert en **couches** de silhouettes éclairées par le ciel (3 plans), pour qu'aucune ligne d'horizon ne soit plate.
- **Éléments de circuit** (tribunes, bâtiments de stands, passerelles, panneaux de freinage, mâts de drapeaux, tours de chronométrage) : voir `06-circuits.md`.

### 2.10 Particules
Effets existants [DOC : étincelles, débris, fumée, vapeur] **refondus** sur un seul système : particules en **instances**, **douces** (elles s'estompent au contact du décor), **ombrées** par la lumière du jour. Budgets par niveau.

### 2.11 Performance
- **Instances** pour tout ce qui se répète (arbres, panneaux, spectateurs, bordures).
- **Secteurs de visibilité** : la piste est découpée en secteurs (de ~100 m) ; on ne dessine que les secteurs devant la caméra et ceux qu'on voit dans le rétroviseur.
- **Niveaux de détail** : à chaque objet, 3 à 4 versions selon la distance.
- **Chargement par secteur** des textures lourdes.
- **Compilation anticipée** des programmes de rendu pendant l'écran de chargement (pas de saccade à la première pluie).
- **Résolution adaptative** [DOC] et niveau **Auto** [DOC : monte et descend] conservés.

## 3. Mode Photo et replay « cinéma »

- **Accumulation temporelle** : on rend 16 à 64 images de la même scène en déplaçant légèrement la caméra. On obtient un anticrénelage parfait, une **profondeur de champ** et un **flou de mouvement** de qualité cinéma, **sans coût en course**.
- Résolution jusqu'à 4K, **enregistrement** en image.
- **Replay** : la même technique appliquée à la **pause** sur une image (le replay en lecture reste en qualité normale).
- Réglages : heure, nuages, météo, exposition, grain, caméra libre, hélicoptère. Existent déjà en partie [DOC : mode photo].

## 4. Niveaux graphiques

| Fonction | Ultra bas | Bas | Moyen | Haut | Hyper | Hyper Max | Photo |
|---|---|---|---|---|---|---|---|
| Ciel procédural | simple | oui | oui | oui | oui | oui | oui |
| Lumière d'environnement | fixe | fixe | oui | oui | oui | oui | oui |
| Ombres | blob | 1 zone | 1 zone | 3 zones | 4 zones | 4 zones, nettes | max |
| Occlusion précalculée | décor | décor | + voitures | oui | oui | oui | oui |
| Occlusion temps réel | — | — | — | — | oui | oui | oui |
| Sondes de lumière | — | — | oui | oui | oui | oui | oui |
| Vernis, paillettes | — | — | vernis | oui | oui | oui | oui |
| Réflexions locales | — | — | — | — | partiel | oui | oui |
| Réflexions d'écran (mouillé) | — | — | — | — | — | oui | oui |
| Embruns, poussière | — | réduits | oui | oui | oui | doublés | oui |
| Bloom | — | — | — | oui | oui | oui | oui |
| Profondeur de champ, flou | — | — | — | — | oui | oui | oui |
| Rayons de lumière | — | — | — | — | — | oui | oui |
| Brume de chaleur | — | — | — | — | — | oui | oui |
| Relief par parallaxe | — | — | — | — | — | oui | oui |
| Foule 3D, décor dense [DOC] | — | — | — | — | oui | oui | oui |
| Anticrénelage | — | léger | léger | oui | oui | temporel | accumulation |
| Version de la voiture | niveau 3 | niveau 3 | niveau 2 | niveau 2 | niveau 1 | niveau 0 | niveau 0 |

(Les niveaux d'une voiture : voir `05-voitures.md` §2.)

### Budgets visés (30 voitures, circuit chargé)
Revus en R15, après R12. Les budgets ne changent pas. La mémoire compte désormais toute la mémoire de la carte graphique : textures, tampons de rendu et image affichée. Les appels de dessin sont ceux de la pire image, toutes passes comprises (ombres, reflets, post-traitement). Les triangles sont la médiane des images. Mesures : `tools/harness/rendu.js --budget --cars=30`, détail dans `docs/refonte/R15.md`.

| Niveau | Triangles | Appels de dessin | Mémoire de la carte graphique | Mesuré en R15 (pire de 4 circuits) | Remarque |
|---|---|---|---|---|---|
| Ultra bas | ≤ 70 000 | ≤ 120 | ≤ 60 Mo | 64 937 · 105 · 28,5 Mo | Le budget de 71 500 est conservé [DOC] ; Super-ovale : 61 733 triangles |
| Bas | ≤ 150 000 | ≤ 140 | ≤ 100 Mo | 83 413 · 113 · 34,4 Mo | |
| Moyen | ≤ 300 000 | ≤ 180 | ≤ 160 Mo | 224 881 · 156 · 47,4 Mo | |
| Haut | ≤ 600 000 | ≤ 250 | ≤ 260 Mo | 510 769 · 179 · 64,9 Mo | Au moment du plan : 317 000 [DOC] |
| Hyper | ≤ 1 200 000 | ≤ 350 | ≤ 400 Mo | 1 155 122 · 235 · 100,3 Mo | |
| Hyper Max | ≤ 2 500 000 | ≤ 500 | ≤ 600 Mo | 1 620 625 · 472 · 341,3 Mo | PC avec carte graphique |

**Mesures après la passe « niveaux plus économes, Hyper Max enrichi »** (2 circuits : Grand Prix routier et stock-car court, 30 voitures, pire des deux) :

| Niveau | Avant | Après | Ce qui a changé |
|---|---|---|---|
| Moyen | 242 145 · 154 | 240 801 · 126 | numéros et logos masqués au-delà de 85 m |
| Haut | 557 077 · 177 | 453 195 · 147 | voitures à plus de 45 m : ombre simple au sol ; numéros au-delà de 120 m |
| Hyper | 1 213 760 · 233 (hors budget) | 897 820 · 204 | ombre réelle jusqu'à 60 m ; la foule ne projette plus d'ombre |
| Hyper Max | 1 762 561 · 468 | 1 934 329 · 456 | voitures au niveau de détail 4, ombres réelles jusqu'à 90 m, reflets de la scène sur la piste mouillée, rayons du soleil, air chaud (échappements, piste au loin) |

(triangles · appels de dessin de la pire image ; mémoire inchangée.)

**Ultra bas au strict nécessaire** (`js/15zzq-ultrabas.js`) : temps de dessin d'une image en rendu logiciel (768 × 432, 30 voitures), avant → après :

| Circuit | Jour | Nuit |
|---|---|---|
| Grand Prix routier | 25,9 → 11,4 ms | 32,7 → 11,7 ms |
| Stock-car court | 27,2 → 11,9 ms | 35,7 → 11,1 ms |

Ce qui compte : le ciel devient une couleur unie (la grande sphère du ciel coûtait environ 40 % de l'image), pas d'anticrénelage (environ 25 %, choisi à la création du contexte, donc au lancement du jeu), et la nuit une lumière constante remplace les taches de lumière et les faisceaux des phares (des surfaces transparentes qui se superposent, environ 15 %). Essayé sans effet notable : enlever la couleur des bâtiments (elle ne coûte rien), raccourcir la distance de vue (le brouillard cache déjà le lointain). Essayé et écarté : le décor sans éclairage (environ 15 % de moins, mais tout devient plat et illisible), une résolution plus basse (l'image devient floue ; le niveau Auto baisse déjà la résolution si besoin). Code : `js/15zzp-ombres.js` (ombres), `CarFar` dans `js/15zzk-robustesse.js` (numéros), `Post` dans `js/15l-ambiance.js` (effets d'Hyper Max, compilés seulement à ce niveau).

**[À CONFIRMER sur de vrais appareils]** : mes mesures se font en rendu logiciel. Elles donnent des **comptes** (triangles, appels, mémoire) fiables et des **temps** faux. Le niveau Auto décide sur l'appareil réel.

## 5. L'atelier : comment je fabrique les assets sans que tu aies rien à fournir

Un dossier `tools/atelier/` (scripts Python et Node) que **j'exécute moi-même** ; leurs résultats sont rangés dans le jeu. Le jeu **ne dépend d'aucun service en ligne** et fonctionne hors ligne comme avant.

### 5.1 Textures de matière
- **Génération** de jeux complets (couleur, normale, rugosité, occlusion) : asphalte neuf, asphalte usé, asphalte réparé, béton, béton à joints, terre sèche, terre humide, argile, gravier, herbe tondue, herbe haute, sable, neige, glace, brique, bois, tôle, peinture, caoutchouc, tissu, carbone.
- **Méthode** : bruits à plusieurs échelles, agrégats (cellules) pour les granulats, fissures (réseaux de lignes), usure, saleté, **rendus pour être sans raccord** (motif répétable).
- **Tailles** : 512 (téléphone) et 1024 ou 2048 (PC). Format compressé (WebP). Mipmaps à la création.
- **Réglage de rugosité** précis (c'est ce qui donne la sensation de matière).

### 5.2 Voitures
Un **« atelier de carrosserie »** : à partir d'une fiche (dimensions, profils de côté / dessus / face, liste de pièces), il fabrique la voiture en pièces séparées. Détails dans `05-voitures.md` §1. Sorties : une voiture en **4 niveaux de détail**, avec occlusion précalculée, jeux de coordonnées de texture (matière et livrée), pièces nommées pour les dégâts.

### 5.3 Décors
- **Bibliothèque d'objets** fabriquée par des scripts : tribunes (3 modèles), bâtiments de stands (4), tours de chronométrage, panneaux, mâts de drapeaux, poteaux de projecteur, passerelles, ponts, grillages, tunnels, arbres (6 espèces), buissons, rochers, bateaux, conteneurs, grues, immeubles (8 types), maisons, yachts, caravanes, tentes.
- Chacun en **2 à 4 niveaux de détail** et en **instances**.

### 5.4 Compression et format
- **Maillages** : un format binaire compact avec compression (glTF binaire et compression de maillages, ou format maison **[À CONFIRMER]** au lot 0). Les chargeurs sont ajoutés à `vendor/` au même format que Three.js r187 (script classique).
- **Textures** : WebP ; normales et rugosités groupées dans les canaux d'une même image pour réduire les lectures.
- **Niveaux de détail automatiques** par simplification de maillage.

### 5.5 Sondes de lumière et occlusion précalculées
- Le script lance des **rayons** dans la scène (structure d'accélération en Node) pour calculer :
  - l'**occlusion** par sommet de chaque objet ;
  - les **sondes** le long du circuit (ciel + lampes + ombres de bâtiments) pour chaque heure du jour du circuit ;
  - la **carte de lumière** des circuits de nuit.
- Les résultats sont des petites textures et tables rangées avec le circuit.

### 5.6 Paquets et chargement
| Paquet | Contenu | Taille visée |
|---|---|---|
| **Cœur** | Moteur de rendu, matières communes, ciel, interface, kart, 1 circuit | ≤ 10 Mo |
| **Voiture / catégorie** | Les 3 modèles de la catégorie, 4 niveaux de détail | ≤ 2 Mo |
| **Décor / famille** | Textures du sol, arbres, bâtiments, panneaux de la famille | ≤ 4 Mo |
| **Circuit** | Sondes, carte de lumière, relief, éléments uniques | ≤ 1 Mo |
| **Total installé** | Toutes catégories, tous décors | ≤ 120 Mo |

- Les paquets sont **chargés à la demande** puis **gardés** par le service worker pour le hors-ligne.
- Un bouton **« Tout télécharger pour jouer hors ligne »** (Réglages) précharge tout.
- La liste du service worker est **calculée par l'outil existant** [DOC : `tools/sw-version.js`], étendu aux paquets.

### 5.7 Route B : textures scannées (optionnelle)
Si tu autorises le réseau de cet environnement à joindre des sites de textures libres de droits (D2), l'atelier les intègre :
- **Asphalte, béton, herbe, terre, gravier, neige** scannés : gain net sur l'impression de réel au sol.
- **Ciels** capturés pour la lumière d'environnement (en plus du ciel procédural).
- Les **licences** (domaine public) sont notées dans un fichier `docs/CREDITS.md`.

Sans cette route, la route A tient seule.

## 6. Personnages

| Personnage | Je veux |
|---|---|
| **Pilote** | Casque avec **visière réfléchissante**, **gants**, **volant** tenu, **bras animés** par l'entrée de direction, **tête qui regarde dans le virage**. Combinaison aux couleurs de la livrée. Visible en cockpit, replay, podium. |
| **Équipe des stands** [DOC] | Combinaisons à la couleur de l'écurie, **casques**, gants ; plus de variété (8 silhouettes) ; animations de travail (cric, roues, ravitailleur, panneau) [DOC] **plus fluides**. |
| **Commissaires** [DOC] | Gilets, drapeaux animés dans les postes de commissaires (**postes avec drapeaux** le long de la piste). |
| **Spectateurs** [DOC : foule 3D] | 16 types (couleurs, drapeaux, parapluies sous la pluie, bras levés aux dépassements). |
| **Portraits d'histoire** | Voir `02-histoire.md` §3. |

## 7. Interface (rendu)

Voir `07-interface-son-camera.md` §1 pour le détail. En résumé : une **charte** commune (typographie Barlow [DOC], couleurs, icônes, animations), **décors 3D vivants** dans les menus, habillage télévisé en course.

## 8. Contrôle qualité

### 8.1 Banc de captures
Un script (Chromium + Playwright, comme les audits) qui produit, pour une liste fixe :
- **Circuits** : 3 ambiances (jour, soir, nuit ; plus pluie si le circuit s'y prête) × 4 positions de caméra (grille, virage, ligne droite, stands) × 3 niveaux (Bas, Haut, Hyper Max).
- **Voitures** : 5 angles (trois-quarts avant, côté, arrière, roue, cockpit) × 2 lumières (jour, nuit) × 2 niveaux de détail.
- **Planches de contact** assemblées (ImageMagick), avant et après.

### 8.2 Ce que je regarde
Je **regarde chaque capture** et je note les 12 critères (§1.3). Toute note inférieure au plancher bloque le lot. Je fais autant de passes que nécessaire (comptez **6 à 8 passes** pour une voiture de référence).

### 8.3 Régressions
- **Comparaison pixel à pixel** de scènes témoins pour vérifier qu'un changement n'en modifie pas d'autres.
- **Budgets** (triangles, appels, mémoire) vérifiés à chaque lot.
- **Toutes les captures** des lots sont rangées dans `docs/` avec le rapport.

### 8.4 Sur de vrais appareils **[À TOI]**
À la fin des lots 3, 5, 8 : quelques minutes de jeu sur ton appareil (PC et téléphone) pour confirmer fps et rendu.

## 9. Risques

| Risque | Gravité | Réponse |
|---|---|---|
| **Voitures fabriquées par code insuffisamment belles** | Élevée | Commencer par le kart (le plus simple). Planches de contact et passes. Accepter un niveau de détail légèrement plus bas si le gain est faible. |
| **Livrée et dégâts incompatibles avec un maillage détaillé** | Élevée | Le test de dimensions et de suivi de tôle est fait **dès le premier modèle** (kart). |
| **Poids du jeu** | Moyenne | Paquets à la demande ; plafond de 120 Mo ; bouton de téléchargement complet facultatif. |
| **Performance sur téléphone** | Élevée | Niveaux Ultra bas / Bas **gardés légers** ; Hyper et Hyper Max **optionnels** sur téléphone avec avertissement [DOC]. |
| **Mes mesures en rendu logiciel** | Moyenne | Comptes (triangles, appels, mémoire) fiables ; fps réels **[À TOI]**. |
| **Chargeurs et passes à ajouter à `vendor/`** | Moyenne | Procédure déjà employée pour Three r187 ; test au lot 0. |
| **Code en surcouches** [DOC : audit 6] | Élevée | Le moteur v2 est **un nouveau module** qui remplace les surcouches de rendu, pas une couche de plus. Lot 3 : lecture et consolidation. |
