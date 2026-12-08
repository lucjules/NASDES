# 05 · Les voitures : 21 catégories, une par une

> Base : README (9 catégories d'origine + nouvelles : 21 au total [DOC : `AUDIT_JOUEUR.md`, `AUDIT_JOUEUR_2.md`]), formes arrondies à 4 niveaux de détail, détails Hyper Max (disques percés, étriers, écrou central, lettrage de pneus, suspensions, échappements, crochets, antenne, diffuseur, feu de pluie), éditeur de livrée (9 motifs, numéro, jantes, aileron, logos), dégâts visibles, 3 modèles par catégorie (Standard, Agile, Puissante), `AUDIT_6.md` §3.6 (chiffres).
>
> **Toutes les voitures sont inspirées de classes réelles et inventées** (D14) : aucune marque, aucun logo, aucune silhouette copiée. Les dimensions sont **[À SOURCER]** pour les classes réelles. Les valeurs ci-dessous sont des **ordres de grandeur de référence** servant de point de départ.

## 1. L'atelier de carrosserie (commun à toutes)

### 1.1 Fiche d'une voiture (données, pas code)
Chaque modèle est décrit par une fiche : empattement, voies avant / arrière, hauteur, longueur, largeur, porte-à-faux, position du centre de gravité, **profils** (côté, dessus, face) en courbes de contrôle, **liste de pièces**, positions des roues, du pilote, des feux, des prises d'air.

### 1.2 Fabrication
1. **Carrosserie** par **lissage entre sections** : une série de coupes transversales (rectangle aux angles arrondis, ellipse, forme de bulle) liées par des courbes. Les **passages de roue** sont creusés dans les coupes (pas de découpe booléenne : plus robuste).
2. **Pièces séparées** (capot, ailes, portières, toit, pare-chocs, ailerons, rétroviseurs, bas de caisse, diffuseur) avec **joints** (rainures) entre elles.
3. **Pièces du catalogue** : profils d'ailes (plans à profil de portance, plaques latérales, volets), rétroviseurs, échappements, prises d'air, phares, feux, antennes, crochets de remorquage, tuyaux de roll cage, sièges, volants, tableaux de bord, harnais, extincteurs, filets de fenêtre.
4. **Roues complètes** (voir §1.5).
5. **Châssis visible** (suspensions, triangles, amortisseurs, barres) quand la catégorie les expose.
6. **Coordonnées de texture** : un jeu pour les matières, un pour la **livrée** (chaque panneau projeté à plat), un pour l'occlusion.
7. **Sorties** : 4 niveaux de détail (§2), occlusion précalculée, panneaux nommés pour les dégâts.

### 1.3 Peinture et livrée
- Les **couleurs, motifs, numéro, logos de sponsors, jantes** de l'éditeur de livrée [DOC] sont **peints sur une texture** appliquée aux panneaux.
- **Numéros de portière** et **numéro sur le toit** pour les catégories qui l'exigent (stock-car, Legends, terre).
- Les logos suivent la tôle quand elle est cabossée [DOC : audit 7].
- **Peinture** : vernis et paillettes aux niveaux Haut et plus (`04-graphismes.md` §2.3).

### 1.4 Dégâts visibles
| Dégât | Effet visuel |
|---|---|
| **Cabossage** | Les sommets des panneaux sont déplacés (déformation) avec un **masque de rigidité** par zone (le capot s'écrase plus que le toit). Carte de normales de bosses ajoutée. |
| **Rayures** | Traces de frottement là où la voiture a touché un mur [DOC]. |
| **Pièces qui pendent / tombent** | Pare-chocs, ailerons, rétroviseurs, bas de caisse, diffuseur [DOC] ; chaque pièce est un objet séparé qui garde la forme de la voiture jusqu'à la chute. |
| **Peinture écaillée** | Là où la tôle est abîmée. |
| **Vitres** | Fêlures, éclats, trou si le pare-brise est atteint. |
| **Roues** | Jante qui frotte, crevaison, affaissement [DOC]. |
| **Fumée / vapeur / flammes** | Moteur qui casse, radiateur percé, huile. |

### 1.5 Roues (un seul modèle pour tout le jeu, paramétré)
- **Pneu** : rayon, largeur, **flanc** avec lettrage [DOC], **sculptures** (slick, pluie, terre, neige, cloutés), **bande de couleur de gomme** (monoplace) [DOC].
- **Jante** : rayons, branches, **écrou central** [DOC], voiles pleins (aéro).
- **Frein** : disque **percé** [DOC] qui **rougit** [DOC], **étrier** peint [DOC].
- **Moyeu**, **triangles**, **fusée**, **amortisseur** quand ils sont visibles.
- **Rotation réaliste** : les rayons se fondent en flou à haute vitesse (effet « roue de cinéma » : on voit parfois les rayons tourner à l'envers).

### 1.6 Intérieur
- **Cockpit** avec **volant**, **mains** et **tableau de bord** [DOC : audit 6]. Cible : écran du volant qui montre le rapport, les tours, l'écart.
- **Siège baquet**, **harnais**, **arceau**, **filet**, **extincteur**.
- Caméra **cockpit** à la hauteur des yeux du pilote, avec **mouvement de tête** (voir `07-interface-son-camera.md` §3).

## 2. Niveaux de détail

| Niveau | Quand | Triangles | Contenu |
|---|---|---|---|
| **0** (référence) | Voiture du joueur et 3 plus proches, Hyper Max | 80 000 à 150 000 | Tout : détails de roue, suspensions, câbles, pièces de moteur visibles, intérieur complet. |
| **1** | 8 voitures proches, Hyper | 25 000 à 40 000 | Roues complètes, silhouette précise, pièces principales. |
| **2** | Voitures à moyenne distance, Haut / Moyen | 6 000 à 10 000 | Pièces fusionnées, roues simplifiées. |
| **3** | Loin, Bas / Ultra bas | 1 200 à 2 000 | Silhouette, pas de roues séparées. |
| **Plaque** | Très loin | 2 | Image de la voiture vue de côté. |

Budgets d'une scène à 30 voitures : voir `04-graphismes.md` §4.

## 3. Les 21 catégories

Chaque fiche : **Classe de référence** · **Dimensions (à sourcer)** · **Je veux voir** · **Je veux entendre / ressentir** · **Rôle**.

### 3.1 Karting
- **Classe** : karting de compétition (classe boîte ou 125 cm³).
- **Dimensions** : environ 1,4 m de large, 1,8 à 2,0 m de long ; pas de suspension.
- **Je veux voir** : **châssis tubulaire apparent**, **carénages plastique** (avant, latéraux), **pare-chocs avant et arrière en tubes**, **siège coque**, **petit volant**, **roues à axes**, pneus lisses, **disque de frein arrière**. Pilote **très visible** (casque, combinaison, gants). Pare-chocs avant mobile (il touche). Plaque numéro avant et sur les carénages.
- **Entendre / ressentir** : moteur aigu, **sifflement du 2 temps**, claquement à la décélération ; **sous-virage** et **roue arrière intérieure qui se lève** [DOC] dans les épingles ; **aspiration** forte ; **frein sec**.
- **Rôle** : **acte 1 de l'histoire**. Premier modèle fabriqué.

### 3.2 Tondeuses
- **Classe** : course de tondeuses autoportées (tracteur de tonte transformé).
- **Je veux voir** : **carter de tonte** rond avec **numéro peint**, **roues arrière larges**, **roll bar**, **siège rudimentaire**, **échappement vertical**, **herbe projetée** par les lames sur les côtés.
- **Entendre / ressentir** : toux de petit moteur, **feuilles d'herbe qui volent**.
- **Rôle** : Course rapide, saison personnalisée.

### 3.3 Derby
- **Classe** : voitures de derby de démolition (berlines et breaks usés).
- **Je veux voir** : carrosserie **déjà abîmée à l'état neuf** (dégâts légers), **portes soudées**, **numéros peints à la bombe**, vitres retirées, **coffre attaché par chaîne**, pneus usés, peinture écaillée, rouille.
- **Entendre / ressentir** : **bruit de métal** à chaque contact, **vapeur** au moindre choc, 0–100 > 6 s (**[À SOURCER]**).
- **Rôle** : Course rapide, saison personnalisée.

### 3.4 Monster truck
- **Classe** : camions monstres de spectacle.
- **Dimensions** : ≈ 3,5 m de haut, ≈ 3,6 m de large, **pneus de ≈ 1,7 m** (**[À SOURCER]**).
- **Je veux voir** : **carrosserie en plastique** de pick-up aux courbes exagérées, **énormes pneus à crampons**, **suspension à long débattement** apparente avec amortisseurs, **cage visible**, flammes d'échappement à l'accélération. **La caisse oscille** à chaque bosse.
- **Entendre / ressentir** : moteur grave, **claquements de suspension**, **vol et retombée** [DOC] avec **gros écrasement**. Vitesse maximale ≈ **105 km/h** [DOC : audit 6].
- **Rôle** : Course rapide, saison personnalisée. **Stade des Titans**.

### 3.5 Drift
- **Classe** : coupé sportif préparé pour le drift.
- **Je veux voir** : **ailes larges**, **stance** (voies larges, roues très inclinées), **aileron fixe**, **numéro sur les portes**, **autocollants**, **fumée de pneus épaisse** à l'arrière, pneus **tendres** à l'arrière qui fument, jantes à rayons voilées.
- **Entendre / ressentir** : **cris de pneus**, coupure d'allumage à chaque changement de rapport, **braquage inversé** ; points de drift [DOC].
- **Rôle** : Course rapide, saison personnalisée. **Arène du Môle**.

### 3.6 Rallycross
- **Classe** : voitures de rallycross (compactes à 4 roues motrices, ailes élargies).
- **Je veux voir** : **bavettes**, **protège-fond**, **aile arrière haute**, **phares additionnels**, **crochets de remorquage** [DOC], **numéro sur le toit**, **pneus à sculptures** mixtes, **terre et gravier projetés**.
- **Entendre / ressentir** : **turbo qui siffle**, décharge de suralimentation, **sauts** et réceptions, tour joker [DOC].
- **Rôle** : Course rapide, saison personnalisée. **Carrière de Roche-Grise**, Pins, Val d'Ombre.

### 3.7 Midgets
- **Classe** : monoplaces d'ovale de terre, petites et légères.
- **Je veux voir** : **cage tubulaire apparente**, **roues découvertes**, **pas d'aileron** (ou petit), **pneus larges**, **réservoir exposé**, **pilote assis très bas**, **peinture à flammes**.
- **Entendre / ressentir** : moteur nerveux, **lancer de terre** par les roues arrière.
- **Rôle** : Voie Ovale (saison de terre), Course rapide.

### 3.8 Sprint cars
- **Classe** : sprint cars de terre (à ailes).
- **Je veux voir** : **grande aile supérieure** sponsorisée (la silhouette), **aile avant**, **châssis décalé**, **pneus arrière très larges**, **barres de torsion**, **grosse arrivée d'air**.
- **Entendre / ressentir** : moteur très bruyant et aigu, **lancer de terre**, **braquage à gauche en dérapage**.
- **Rôle** : Voie Ovale (saison de terre).

### 3.9 Modifieds
- **Classe** : modifieds de terre (carrosserie semi-ouverte, aspect « bricolé »).
- **Je veux voir** : **caisse décalée**, **roues avant découvertes**, **toit court**, **grand pare-brise**, **aile arrière en lame**, autocollants nombreux.
- **Entendre / ressentir** : moteur rugueux, **glissades contrôlées** sur terre.
- **Rôle** : Voie Ovale (saison de terre).

### 3.10 Super-modifieds
- **Classe** : monoplaces d'ovale à roues découvertes plus puissantes que les modifieds.
- **Je veux voir** : **ailerons avant et arrière**, **moteur apparent**, **roues larges**, **siège décalé**, **pas de toit**.
- **Rôle** : Voie Ovale (saison de terre, au choix).

### 3.11 Legends
- **Classe** : voitures à l'échelle 5/8 de coupés des années 1930, à moteur de moto.
- **Je veux voir** : **petite carrosserie arrondie rétro**, **ailes saillantes**, **calandre verticale**, **pneus étroits**, **pare-chocs en tubes**, **numéros très visibles**, **phares peints**.
- **Entendre / ressentir** : **moteur moto** qui monte dans les tours, **voiture légère qui danse** ; vitesse maximale ≈ **160 km/h** [DOC : audit 6].
- **Rôle** : **Acte 2, voie Ovale, étape A1**. Deuxième voiture fabriquée.

### 3.12 Late models
- **Classe** : late models d'ovale court.
- **Je veux voir** : **carrosserie en coin** (nez bas, toit bas), **lame d'aileron arrière large**, **vitres peintes**, **pare-brise incliné**, **pneus à flancs droits**, **décalage visible** des roues avant, **numéros sur les portes et le toit**.
- **Entendre / ressentir** : V8 fort, **crissement latéral** dans les virages à plat, **poussée de pare-chocs** aux relances.
- **Rôle** : **Acte 2, voie Ovale, étape A2**.

### 3.13 Camions
- **Classe** : pick-up de course d'ovale.
- **Je veux voir** : **silhouette de pick-up**, **benne couverte**, **grand pare-brise**, **aileron arrière en lame**, **gros pneus**, **pare-chocs à jupe**, **filets de fenêtre**.
- **Entendre / ressentir** : **V8 grave**, caisse **lourde** (masse ≈ 1,5 t de plus que les late models), **accélération plus lente** [DOC : audit 6, ≈ 2,2 t].
- **Rôle** : **Acte 2, voie Ovale, étape A4**.

### 3.14 Stock-car
- **Classe** : voitures de course de grande série d'ovale (type Cup).
- **Dimensions** : ≈ 5 m × ≈ 1,95 m × ≈ 1,3 m, ≈ 1 500 kg (**[À SOURCER]**).
- **Je veux voir** : **carrosserie en coupé** (4 portes factices), **phares peints** (autocollants), **filets de fenêtre**, **grosses roues**, **aileron arrière en lame**, **splitter avant plat**, **numéro sur les portes et le toit**, **sponsors sur tout le corps**, **filet de fenêtre côté pilote**, **bande de pare-brise**. Sur les superspeedways : **bride d'admission** (puissance réduite, peloton plus compact) comme règle de série, pas comme pièce visible.
- **Entendre / ressentir** : **V8 vibrant**, **pétarades au lever de pied** [DOC], **poussée de pare-chocs**, **flottement à 300 km/h** dans le sillage.
- **0–100 ≈ 3,5 s** [DOC : cible].
- **Rôle** : **Acte 2, voie Ovale, étape A5**. Finale de l'histoire.

### 3.15 Rétro (« Anciennes »)
- **Classe** : coupés et berlines musclés des années 1960 et 1970.
- **Je veux voir** : **pare-chocs chromés**, **calandre à gros barreaux**, **ailes bombées**, **pneus étroits à flanc blanc**, **bandes de course**, **caisse qui roule beaucoup**, **volant en bois**.
- **Entendre / ressentir** : **V8 à carburateurs**, **grondement grave**, **freinage long** (**≈ 1 g** en virage [DOC : cible]).
- **Rôle** : Course rapide, saison personnalisée, **coupes d'intersaison** de l'histoire.

### 3.16 Indy (monoplaces ovales)
- **Classe** : monoplaces à roues découvertes pour ovales rapides.
- **Je veux voir** : **ailerons à profils** (réglés pour l'ovale : peu d'incidence), **roues découvertes**, **halo ou écran de protection**, **cockpit étroit**, **boîtier de l'écran de dashboard**, **pneus à code de couleur**.
- **Entendre / ressentir** : **vrombissement aigu**, **aspiration très forte** à 350 km/h, **voitures qui flottent en groupe**.
- **Rôle** : **Passerelle** facultative entre Ovale et Vitesse (voir `02-histoire.md` §7.1).

### 3.17 Hypercars
- **Classe** : prototypes d'endurance de la classe reine.
- **Je veux voir** : **grandes ailes de roues**, **cockpit en bulle**, **aileron arrière large**, **nageoire de stabilité**, **feux de jour en bande**, **phares à LED**, **diffuseur large**, **couleurs de classe**, **code de couleur du pare-brise**.
- **Entendre / ressentir** : **V6 hybride**, **sifflement du turbo**, **récupération** audible ; **conduite de nuit** avec **phares réels**.
- **Rôle** : Voie Endurance (C3).

### 3.18 Prototypes
- **Classe** : prototypes d'endurance (classe intermédiaire).
- **Je veux voir** : proche des hypercars, **plus compact**, **cockpit en bulle**, **nageoire**, **panneaux de classe**, **phares à LED étroits**.
- **Rôle** : Voie Endurance (C2).

### 3.19 GT
- **Classe** : voitures de grand tourisme de course (type GT3).
- **Je veux voir** : **carrosserie de coupé sportif** large, **gros aileron arrière**, **splitter**, **ailes élargies**, **phares dessinés**, **numéro de porte**, **bandeau de pare-brise**, **prise d'air de toit**, **autocollants de sponsors**.
- **Entendre / ressentir** : **moteur sportif** (6 cylindres à plat ou V8 selon le modèle), **claquement de la boîte séquentielle**, **ABS** audible.
- **Rôle** : Voie Endurance (C1) ; offre de bifurcation en voie Vitesse.

### 3.20 Formule électrique
- **Classe** : monoplace électrique de ville.
- **Je veux voir** : **roues découvertes**, **ailerons simples**, **couvertures de roues arrière**, **halo**, **cockpit étroit**, **feux de statut (lumières de mode attaque)** qui **s'allument en bleu** [DOC : bouton ATTAQUE].
- **Entendre / ressentir** : **sifflement électrique** (**le son monte avec la vitesse**), pas de moteur thermique, **récupération** audible au freinage, **crissement de pneus** de ville.
- **Rôle** : **Voie Vitesse, étape B2a**.

### 3.21 Grand Prix
- **Classe** : monoplace de formule reine.
- **Dimensions** : ≈ 5,6 m × ≈ 2,0 m, masse minimale proche de 800 kg (**[À SOURCER]**).
- **Je veux voir** : **aileron avant à éléments multiples**, **aileron arrière avec volet DRS** [DOC] qui **s'ouvre**, **pontons latéraux**, **halo**, **prise d'air au-dessus du casque**, **roues à carénage**, **fond plat avec diffuseur**, **feu de pluie** qui **clignote** [DOC], **antennes et caméras embarquées**, **fines pièces de carbone** (reflets allongés), **freins qui rougissent** [DOC].
- **Entendre / ressentir** : **moteur hybride** aigu, **coupures à la décélération**, **rafales** à la sortie des virages, **g latéral fort** en virage rapide avec appui, **0–100 plus long** (traction limitée) [DOC : cible].
- **Rôle** : **Voie Vitesse, étape B3**. Finale de l'histoire.

## 4. Les trois modèles par catégorie [DOC]

Pour chaque catégorie, **Standard**, **Agile**, **Puissante** [DOC]. Je veux qu'ils soient **différents à l'œil** :

| Modèle | Silhouette | Rôle |
|---|---|---|
| **Standard** | La référence de la catégorie. | Équilibre. |
| **Agile** | **Plus court**, **ailes plus fines**, **voies plus étroites**. | Réactif, moins de vitesse de pointe. |
| **Puissante** | **Plus large**, **prises d'air plus grosses**, **ailerons plus marqués**. | Plus rapide en ligne, moins stable. |

## 5. Ordre de fabrication

| Lot | Voitures |
|---|---|
| 5 | **Kart** (modèle de référence : test de dimensions, livrée, dégâts) |
| 8 | **Legends**, **Late models**, **Stock-car**, **Camions** |
| 9 | **Monoplace d'accès** (nouvelle), **Formule électrique**, **Grand Prix** |
| 10 | **Midgets**, **Sprint cars**, **Modifieds**, **Super-modifieds** |
| 11 | **GT**, **Prototypes**, **Hypercars** |
| 12 | **Rétro**, **Indy**, **Tondeuses**, **Derby**, **Monster truck**, **Drift**, **Rallycross** |

Chaque voiture passe le **test de dimensions** (écart ≤ 3 % avec la fiche), le **test de livrée** (le numéro et les logos suivent la tôle cabossée), le **test de dégâts** (chaque pièce se détache et tombe sans traverser le sol), la **grille de qualité visuelle** et les **budgets** de triangles.

## 6. Monoplace d'accès (nouvelle catégorie)

**Pourquoi** : les listes de catégories [DOC] ne contiennent pas de petite monoplace entre le kart et le Grand Prix. **À confirmer** au lot 0.

| Élément | Je veux |
|---|---|
| **Base** | Une version du Grand Prix **bridée** : environ 60 % de la puissance, 50 % de l'appui, **pas de DRS**, pneus moins performants. |
| **Silhouette** | Reconnaissable comme sœur du Grand Prix : mêmes volumes, **ailerons plus simples**, **pas de halo à éléments multiples**. |
| **Nom** | « Formule Régionale » (nom provisoire). |
| **Rôle** | **Voie Vitesse, étape B1**. |
| **Divisions** | Régionale, Nationale, Élite [DOC] (une saison d'histoire suffit). |
