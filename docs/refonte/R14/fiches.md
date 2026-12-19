# Fiches de vérification des 22 disciplines

Sortie de `tools/harness/fiches.js` (refonte R14). Chaque fiche compare ce que fait le jeu en course rapide (8 s après le départ, pilote automatique) à la référence écrite dans le banc, tirée des règlements publics. Performances : mode Réaliste, réservoir à moitié plein, tolérance ±5 %.
Bilan : 313 points conformes, 9 écarts assumés, 0 à corriger · erreurs de page : 0


## stock · stock

Série reine américaine de stock-cars : départ lancé en double file ; neutralisation avec voiture de sécurité, y compris sur les circuits routiers (les jaunes locaux n'y servent qu'aux petits incidents) ; passage par les stands ; ravitaillement ; manches à points depuis 2017 ; « victory lane » ; observateur (spotter) à la radio.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (short) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Neutralisations (roval) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | oui | oui | conforme |
| Règles propres | manches à points | manches à points | conforme |
| Week-end (manche normale) | `fp q:two race` | `fp q:two race` | conforme |
| Silhouette, boîte de collision | stock · 4.93 × 1.97 m | 4.93 × 1.97 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 4.93 × 2.09 m | 4.93 × 1.97 m | conforme : écarts 0.0 % et 6.1 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 305 km/h (-0.0 %) · accélération 3.4 s (+0.0 %) · freinage 30 m (-0.1 %) · adhérence 1.45 g (-0.0 %) | stock-car de la série reine américaine, génération 2022 | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, relative | commun | conforme |
| Avant-course (short) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Avant-course (roval) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Célébration | lane | lane | conforme |
| Radio (short) | observateur d'ovale (trois de front, intérieur, extérieur), 24 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme |
| Radio (roval) | ingénieur (gauche, droite, écarts), 25 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme : hors ovale, les observateurs postés autour du circuit annoncent les voitures à gauche, à droite et les écarts, comme l'ingénieur du jeu |

## truck · truck

Série américaine des pick-up : mêmes règles que la série reine (manches à points, ravitaillement, observateur).

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (short) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Neutralisations (eight) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | oui | oui | conforme |
| Règles propres | manches à points | manches à points | conforme |
| Week-end (manche normale) | `fp q:two race` | `fp q:two race` | conforme |
| Silhouette, boîte de collision | truck · 5.3 × 2.03 m | 5.3 × 2.03 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 5.31 × 2.14 m | 5.3 × 2.03 m | conforme : écarts 0.2 % et 5.4 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 290 km/h (+0.0 %) · accélération 3.8 s (+0.0 %) · freinage 33 m (-0.1 %) · adhérence 1.35 g (+0.0 %) | pick-up de course de la série américaine des camions | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, relative | commun | conforme |
| Avant-course (short) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Avant-course (eight) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Célébration | lane | lane | conforme |
| Radio (short) | observateur d'ovale (trois de front, intérieur, extérieur), 24 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme |
| Radio (eight) | ingénieur (gauche, droite, écarts), 24 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme : hors ovale, les observateurs postés autour du circuit annoncent les voitures à gauche, à droite et les écarts, comme l'ingénieur du jeu |

## dirt · mod

Modifieds sur terre : qualifications, manches, repêchage, finale ; départ lancé en double file ; neutralisations ; pas d'arrêt.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (dirt) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp q:one heats lcq race` | `fp q:one heats lcq race` | conforme |
| Silhouette, boîte de collision | mod · 4.3 × 2.2 m | 4.3 × 2.2 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 4.2 × 2.15 m | 4.3 × 2.2 m | conforme : écarts -2.3 % et -2.3 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 210 km/h (+0.0 %) · accélération 3.3 s (+0.0 %) · freinage 46 m (-0.1 %) · adhérence 1 g (+0.0 %) | modified « big block » sur terre battue | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (dirt) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Célébration | lane | lane | conforme |
| Radio (dirt) | observateur d'ovale (trois de front, intérieur, extérieur), 24 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme |

## retro · vintage

Stock-cars des années 1970 : départ lancé, neutralisations, ravitaillement aux bidons de 11 gallons (règlement 1971), pas de manches à points (elles datent de 2017).

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (short) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Neutralisations (eight) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | oui | oui | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp q:one race` | `fp q:one race` | conforme |
| Silhouette, boîte de collision | vintage · 5.4 × 2 m | 5.4 × 2 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 5.28 × 2.11 m | 5.4 × 2 m | conforme : écarts -2.2 % et 5.5 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 300 km/h (+0.0 %) · accélération 4.2 s (-0.0 %) · freinage 45 m (-0.1 %) · adhérence 1 g (-0.0 %) | stock-car des années 1970 (pneus diagonaux, freins de série renforcés) | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (short) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Avant-course (eight) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Célébration | lane | lane | conforme |
| Radio (short) | observateur d'ovale (trois de front, intérieur, extérieur), 24 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme |
| Radio (eight) | ingénieur (gauche, droite, écarts), 24 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme : hors ovale, les observateurs postés autour du circuit annoncent les voitures à gauche, à droite et les écarts, comme l'ingénieur du jeu |

## hyper · hyper

Hypercars du championnat du monde d'endurance : départ lancé (feux verts au bout du tour de formation) ; jaunes, FCY, voiture de sécurité ; passage par les stands ; ravitaillement ; relais de pilotes ; hybride.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (road) | jaune local, voiture de sécurité virtuelle, voiture de sécurité | jaune local, voiture de sécurité virtuelle, voiture de sécurité | conforme |
| Neutralisations (ring) | jaune local, voiture de sécurité virtuelle, voiture de sécurité | jaune local, voiture de sécurité virtuelle, voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | oui | oui | conforme |
| Règles propres | hybride, relais de pilotes | hybride, relais de pilotes | conforme |
| Week-end (manche normale) | `fp q:sess race` ; une manche sprint sur quatre | `fp q:sess race` | conforme |
| Silhouette, boîte de collision | hyper · 5 × 2 m | 5 × 2 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 4.91 × 1.99 m | 5 × 2 m | conforme : écarts -1.8 % et -0.5 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 340 km/h (+0.0 %) · accélération 2.8 s (+0.0 %) · freinage 26 m (-0.1 %) · adhérence 1.9 g (+0.0 %) | hypercar d'endurance hybride, catégorie reine | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative, feHud | commun | conforme |
| Avant-course (road) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Avant-course (ring) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | podium | podium | conforme |
| Radio (road) | ingénieur (gauche, droite, écarts), 20 messages vus | ingénieur (gauche, droite, écarts) | conforme |
| Radio (ring) | ingénieur (gauche, droite, écarts), 24 messages vus | ingénieur (gauche, droite, écarts) | conforme |

## late · late

Late models sur asphalte : courses courtes sans arrêt prévu, départ lancé, neutralisations.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (short) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp q:one heats race` | `fp q:one heats race` | conforme |
| Silhouette, boîte de collision | late · 4.8 × 1.9 m | 4.8 × 1.9 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 4.74 × 2.05 m | 4.8 × 1.9 m | conforme : écarts -1.2 % et 7.9 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 230 km/h (+0.0 %) · accélération 3.5 s (+0.0 %) · freinage 31 m (-0.1 %) · adhérence 1.35 g (+0.0 %) | super late model sur asphalte | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (short) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Célébration | lane | lane | conforme |
| Radio (short) | observateur d'ovale (trois de front, intérieur, extérieur), 23 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme |

## sprint · sprint

Sprint cars sur terre : même programme ; radio d'équipe interdite dans la principale série (récepteur à sens unique de la direction de course).

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (dirt) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp q:one heats lcq race` | `fp q:one heats lcq race` | conforme |
| Silhouette, boîte de collision | sprint · 4.3 × 1.96 m | 4.3 × 1.96 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 4.3 × 1.99 m | 4.3 × 1.96 m | conforme : écarts 0.0 % et 1.5 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 260 km/h (+0.0 %) · accélération 2.4 s (+0.0 %) · freinage 48 m (-0.1 %) · adhérence 1.2 g (+0.0 %) | sprint car 410 à aileron, sur terre battue (pas de freins avant) | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (dirt) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Célébration | lane | lane | conforme |
| Radio (dirt) | observateur d'ovale (trois de front, intérieur, extérieur), 24 messages vus | radio à sens unique | écart assumé : la radio du jeu est une aide (réglable de Silencieux à Complet) |

## indy · indy

Monoplaces de la série américaine : départ lancé ; neutralisation complète (full course yellow) sur tous les circuits, sans voiture de sécurité virtuelle ; passage par les stands ; ravitaillement ; pas de manches à points ; observateur sur ovale.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (inter) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Neutralisations (road) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | oui | oui | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp q:two race` ; une manche sprint sur quatre | `fp q:two race` | conforme |
| Silhouette, boîte de collision | indy · 5.2 × 1.97 m | 5.2 × 1.97 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 5.13 × 1.99 m | 5.2 × 1.97 m | conforme : écarts -1.3 % et 1.0 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 370 km/h (+0.0 %) · accélération 3 s (-0.1 %) · freinage 23 m (-0.1 %) · adhérence 2 g (+0.0 %) | monoplace de la série américaine (ovales et routiers) | conforme |
| Affichage par défaut | speedfx, spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (inter) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Avant-course (road) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Célébration | bell | bell | conforme |
| Radio (inter) | observateur d'ovale (trois de front, intérieur, extérieur), 24 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme |
| Radio (road) | ingénieur (gauche, droite, écarts), 21 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme : hors ovale, les observateurs postés autour du circuit annoncent les voitures à gauche, à droite et les écarts, comme l'ingénieur du jeu |

## gt · gt

GT de course (GT3) : départ arrêté en course sprint (série européenne « Sprint », championnat allemand), lancé en endurance ; jaunes, zone lente ou voiture de sécurité ; passage par les stands ; arrêt avec ravitaillement et changement de pilote.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | arrêté (feux) | arrêté (feux) | conforme |
| Neutralisations (road) | jaune local, voiture de sécurité virtuelle, voiture de sécurité | jaune local, voiture de sécurité virtuelle, voiture de sécurité | conforme |
| Neutralisations (ring) | jaune local, voiture de sécurité virtuelle, voiture de sécurité | jaune local, voiture de sécurité virtuelle, voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | oui | oui | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp q:sess race` ; une manche sprint sur quatre | `fp q:sess race` | conforme |
| Silhouette, boîte de collision | gt · 4.6 × 2.04 m | 4.6 × 2.04 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 4.53 × 2.02 m | 4.6 × 2.04 m | conforme : écarts -1.5 % et -1.0 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 290 km/h (+0.0 %) · accélération 3.3 s (+0.0 %) · freinage 28 m (-0.1 %) · adhérence 1.6 g (+0.0 %) | GT de course (catégorie GT3) | conforme |
| Affichage par défaut | speedfx, spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, spotR, relative | commun | conforme |
| Avant-course (road) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Avant-course (ring) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | podium | podium | conforme |
| Radio (road) | ingénieur (gauche, droite, écarts), 19 messages vus | ingénieur (gauche, droite, écarts) | conforme |
| Radio (ring) | ingénieur (gauche, droite, écarts), 18 messages vus | ingénieur (gauche, droite, écarts) | conforme |

## gp · f1

Grand Prix (règlement 2022-2025) : départ arrêté aux 5 feux ; jaunes locaux, voiture de sécurité virtuelle, voiture de sécurité ; pénalités de 5 et 10 s ; pas de ravitaillement depuis 2010 ; aileron mobile ; deux gommes sur le sec ; hybride ; qualifications Q1-Q2-Q3 ; podium.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | arrêté (feux) | arrêté (feux) | conforme |
| Neutralisations (road) | jaune local, voiture de sécurité virtuelle, voiture de sécurité | jaune local, voiture de sécurité virtuelle, voiture de sécurité | conforme |
| Neutralisations (ring) | jaune local, voiture de sécurité virtuelle, voiture de sécurité | jaune local, voiture de sécurité virtuelle, voiture de sécurité | conforme |
| Pénalités | en secondes | en secondes | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | aileron mobile, deux gommes, hybride | aileron mobile, deux gommes, hybride | conforme |
| Week-end (manche normale) | `fp q:ko race` ; une manche sprint sur quatre | `fp q:ko race` | conforme |
| Silhouette, boîte de collision | f1 · 5.6 × 2 m | 5.6 × 2 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 5.6 × 1.95 m | 5.6 × 2 m | conforme : écarts 0.0 % et -2.5 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 345 km/h (+0.0 %) · accélération 2.6 s (-0.2 %) · freinage 20 m (-0.1 %) · adhérence 2.2 g (+0.0 %) | monoplace de Grand Prix (règlement 2022) | conforme |
| Affichage par défaut | speedfx, spd, gaps, dmg, tire, drsTag, tower, mode, pos, lapNo, wx, minimap, spotL, relative, feHud | en plus du commun : drsTag, feHud | conforme |
| Avant-course (road) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Avant-course (ring) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | podium | podium | conforme |
| Radio (road) | ingénieur (gauche, droite, écarts), 23 messages vus | ingénieur (gauche, droite, écarts) | conforme |
| Radio (ring) | ingénieur (gauche, droite, écarts), 23 messages vus | ingénieur (gauche, droite, écarts) | conforme |

## proto · proto

Endurance (prototypes LMP2) : départ lancé derrière le leader ; jaunes, neutralisation complète (FCY), voiture de sécurité ; passage par les stands ; ravitaillement ; relais de pilotes ; plateau multi-classes (drapeaux bleus).

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (road) | jaune local, voiture de sécurité virtuelle, voiture de sécurité | jaune local, voiture de sécurité virtuelle, voiture de sécurité | conforme |
| Neutralisations (ring) | jaune local, voiture de sécurité virtuelle, voiture de sécurité | jaune local, voiture de sécurité virtuelle, voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | oui | oui | conforme |
| Règles propres | relais de pilotes, multi-classes | relais de pilotes, multi-classes | conforme |
| Week-end (manche normale) | `fp q:sess race` | `fp q:sess race` | conforme |
| Silhouette, boîte de collision | proto · 4.75 × 1.9 m | 4.75 × 1.9 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 4.73 × 1.88 m | 4.75 × 1.9 m | conforme : écarts -0.4 % et -1.1 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 330 km/h (+0.0 %) · accélération 3 s (-0.1 %) · freinage 24 m (-0.1 %) · adhérence 1.9 g (+0.0 %) | prototype d'endurance de 2e catégorie (LMP2) | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (road) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Avant-course (ring) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | podium | podium | conforme |
| Radio (road) | ingénieur (gauche, droite, écarts), 23 messages vus | ingénieur (gauche, droite, écarts) | conforme |
| Radio (ring) | ingénieur (gauche, droite, écarts), 24 messages vus | ingénieur (gauche, droite, écarts) | conforme |

## kart · kart

Karting (catégorie à boîte KZ) : départ arrêté aux feux ; drapeaux locaux, drapeau rouge ; pénalités en secondes (pas de voie des stands) ; pas d'arrêt ; radio interdite ; manches, préfinale, finale ; podium.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé deux par deux | arrêté (feux) | écart assumé : le jeu suit le départ lancé deux par deux des catégories à prise directe ; la catégorie à boîte de la fiche REAL part arrêtée |
| Neutralisations (kart1) | jaune local | jaune local | conforme |
| Pénalités | en secondes | en secondes | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp q:sess heats prefinal race` | `fp q:sess heats prefinal race` | conforme |
| Silhouette, boîte de collision | kart · 1.85 × 1.4 m | 1.82 × 1.4 m | conforme : écarts 1.6 % et 0.0 % |
| Silhouette, maquette 3D | 1.83 × 1.4 m | 1.82 × 1.4 m | conforme : écarts 0.5 % et 0.0 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 135 km/h (+0.0 %) · accélération 3.4 s (+0.0 %) · freinage 28 m (-0.1 %) · adhérence 2.1 g (+0.0 %) | kart 125 cm³ à boîte (catégorie KZ), pilote compris | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (kart1) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | podium | podium | conforme |
| Radio (kart1) | ingénieur (gauche, droite, écarts), 21 messages vus | pas de radio | écart assumé : la radio du jeu est une aide (réglable de Silencieux à Complet) |

## rx · rx

Rallycross : départ arrêté aux feux, tour joker obligatoire, drapeaux locaux et drapeau rouge, pénalités en secondes, pas d'arrêt ; manches, demi-finales, finale ; podium.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | arrêté (feux) | arrêté (feux) | conforme |
| Neutralisations (rx1) | jaune local | jaune local | conforme |
| Pénalités | en secondes | en secondes | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | tour joker | tour joker | conforme |
| Week-end (manche normale) | `fp heats prefinal race` | `fp heats prefinal race` | conforme |
| Silhouette, boîte de collision | rx · 4.2 × 1.9 m | 4.2 × 1.9 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 4.28 × 2.05 m | 4.2 × 1.9 m | conforme : écarts 1.9 % et 7.9 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 220 km/h (+0.0 %) · accélération 2.1 s (+0.0 %) · freinage 31 m (-0.1 %) · adhérence 1.3 g (+0.0 %) | voiture de rallycross 4 roues motrices (supercar) | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, spotR, relative | commun | conforme |
| Avant-course (rx1) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | podium | podium | conforme |
| Radio (rx1) | ingénieur (gauche, droite, écarts), 23 messages vus | ingénieur (gauche, droite, écarts) | conforme |

## fe · fe

Formule électrique : départ arrêté ; jaunes, neutralisation complète (FCY) et voiture de sécurité ; pénalités en secondes ; pas de ravitaillement, gestion de l'énergie, mode attaque ; qualifications en groupes puis duels.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | arrêté (feux) | arrêté (feux) | conforme |
| Neutralisations (urbain) | jaune local, voiture de sécurité virtuelle, voiture de sécurité | jaune local, voiture de sécurité virtuelle, voiture de sécurité | conforme |
| Pénalités | en secondes | en secondes | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | énergie et mode attaque | énergie et mode attaque | conforme |
| Week-end (manche normale) | `fp q:grp race` | `fp q:grp race` | conforme |
| Silhouette, boîte de collision | fe · 5 × 1.7 m | 5 × 1.7 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 5.06 × 1.64 m | 5 × 1.7 m | conforme : écarts 1.2 % et -3.5 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 320 km/h (+0.0 %) · accélération 2.8 s (+0.0 %) · freinage 26 m (-0.1 %) · adhérence 1.7 g (+0.0 %) | monoplace électrique (3e génération, pneus toutes saisons) | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, spotR, relative, feHud | en plus du commun : feHud | conforme |
| Avant-course (urbain) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | podium | podium | conforme |
| Radio (urbain) | ingénieur (gauche, droite, écarts), 22 messages vus | ingénieur (gauche, droite, écarts) | conforme |

## midget · midget

Midgets sur terre : même programme que les sprint cars, radio à sens unique.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (dirt) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp q:one heats lcq race` | `fp q:one heats lcq race` | conforme |
| Silhouette, boîte de collision | midget · 3.05 × 1.65 m | 3.05 × 1.65 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 3.05 × 1.69 m | 3.05 × 1.65 m | conforme : écarts 0.0 % et 2.4 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 190 km/h (+0.0 %) · accélération 2.8 s (+0.0 %) · freinage 45 m (-0.1 %) · adhérence 1.1 g (+0.0 %) | midget sur terre battue | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (dirt) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Célébration | lane | lane | conforme |
| Radio (dirt) | observateur d'ovale (trois de front, intérieur, extérieur), 25 messages vus | radio à sens unique | écart assumé : la radio du jeu est une aide (réglable de Silencieux à Complet) |

## legends · legends

Legends cars : manches et finale courtes, départ lancé, pas d'arrêt.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (short) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp heats race` | `fp heats race` | conforme |
| Silhouette, boîte de collision | legends · 3.2 × 1.55 m | 3.2 × 1.55 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 3.18 × 1.49 m | 3.2 × 1.55 m | conforme : écarts -0.6 % et -3.9 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 200 km/h (-0.0 %) · accélération 5 s (-0.0 %) · freinage 38 m (-0.1 %) · adhérence 1.1 g (+0.0 %) | Legends car (moteur de moto 1 250 cm³, carrosserie des années 1930 à 5/8) | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (short) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Célébration | lane | lane | conforme |
| Radio (short) | observateur d'ovale (trois de front, intérieur, extérieur), 24 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme |

## smod · smod

Supermodifieds : manches, repêchage et finale, départ lancé, pas d'arrêt.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | lancé | lancé | conforme |
| Neutralisations (short) | neutralisation et voiture de sécurité | neutralisation et voiture de sécurité | conforme |
| Pénalités | passage par les stands | passage par les stands | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp heats lcq race` | `fp heats lcq race` | conforme |
| Silhouette, boîte de collision | smod · 4 × 2.1 m | 4 × 2.1 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 3.9 × 2.13 m | 4 × 2.1 m | conforme : écarts -2.5 % et 1.4 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 270 km/h (+0.0 %) · accélération 2.4 s (+0.0 %) · freinage 28 m (-0.1 %) · adhérence 1.6 g (+0.0 %) | supermodified à moteur décalé et grand aileron | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (short) | wx → grid → eng · dernier plan : moteurs | moteurs (« start your engines ») | conforme |
| Célébration | lane | lane | conforme |
| Radio (short) | observateur d'ovale (trois de front, intérieur, extérieur), 26 messages vus | observateur d'ovale (trois de front, intérieur, extérieur) | conforme |

## drift · drift

Drift : passages notés par des juges, qualifications seul, puis duels en tandem depuis l'arrêt ; pas de pénalité de course ; podium.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | arrêté (feux) | arrêté (feux) | conforme |
| Neutralisations (roads) | jaune local | jaune local | conforme |
| Neutralisations (glace) | jaune local | jaune local | conforme |
| Pénalités | aucune | aucune | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | score de drift | score de drift | conforme |
| Week-end (manche normale) | `fp dq duels` | `fp dq duels` | conforme |
| Silhouette, boîte de collision | drift · 4.5 × 1.95 m | 4.5 × 1.95 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 4.59 × 1.98 m | 4.5 × 1.95 m | conforme : écarts 2.0 % et 1.5 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 250 km/h (+0.0 %) · accélération 3 s (+0.0 %) · freinage 32 m (-0.1 %) · adhérence 1.2 g (-0.0 %) | voiture de drift de compétition (propulsion, pneus de route) | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, driftHud | en plus du commun : driftHud | conforme |
| Avant-course (roads) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Avant-course (glace) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | podium | podium | conforme |
| Radio (roads) | ingénieur (gauche, droite, écarts), 23 messages vus | ingénieur (gauche, droite, écarts) | conforme |
| Radio (glace) | observateur d'ovale (trois de front, intérieur, extérieur), 23 messages vus | ingénieur (gauche, droite, écarts) | écart assumé : sur un tracé en forme d'ovale, l'observateur annonce la voiture d'à côté pendant le tandem |

## derby · derby

Derby de démolition : départ au signal, dernier véhicule en état de rouler gagnant, pas de pénalité de course ni de radio.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | arrêté (drapeau) | arrêté (drapeau) | conforme |
| Neutralisations (eight) | jaune local | jaune local | conforme |
| Neutralisations (lawn) | jaune local | jaune local | conforme |
| Pénalités | aucune | aucune | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | survivants | survivants | conforme |
| Week-end (manche normale) | `survival race` | `survival race` | conforme |
| Silhouette, boîte de collision | derby · 5.5 × 2 m | 5.5 × 2 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 5.4 × 2.11 m | 5.5 × 2 m | conforme : écarts -1.8 % et 5.5 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 140 km/h (+0.0 %) · accélération 11 s (+0.0 %) · freinage 55 m (-0.0 %) · adhérence 0.75 g (+0.0 %) | grosse berline américaine des années 1970 préparée pour le derby | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL | en plus du commun : lapNo | conforme |
| Avant-course (eight) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Avant-course (lawn) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | wreck | wreck | conforme |
| Radio (eight) | pas de radio, 18 messages vus | pas de radio | conforme |
| Radio (lawn) | pas de radio, 18 messages vus | pas de radio | conforme |

## mower · mower

Tondeuses de course : départ au drapeau, drapeaux locaux, pas d'arrêt ni de radio ; manches et finale.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | arrêté (drapeau) | arrêté (drapeau) | conforme |
| Neutralisations (lawn) | jaune local | jaune local | conforme |
| Neutralisations (kart1) | jaune local | jaune local | conforme |
| Pénalités | en secondes | en secondes | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp heats race` | `fp heats race` | conforme |
| Silhouette, boîte de collision | mower · 2.05 × 1.25 m | 2.05 × 1.25 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 2.1 × 1.24 m | 2.05 × 1.25 m | conforme : écarts 2.4 % et -0.8 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 80 km/h (+0.0 %) · accélération 4 s (+0.0 %) · freinage 15 m (-0.1 %) · adhérence 0.6 g (+0.0 %) | tondeuse de course (classe ouverte), pilote compris | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (lawn) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Avant-course (kart1) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | hay | hay | conforme |
| Radio (lawn) | observateur d'ovale (trois de front, intérieur, extérieur), 19 messages vus | pas de radio | écart assumé : la radio du jeu est une aide (réglable de Silencieux à Complet) |
| Radio (kart1) | ingénieur (gauche, droite, écarts), 21 messages vus | pas de radio | écart assumé : la radio du jeu est une aide (réglable de Silencieux à Complet) |

## monster · monster

Camions monstres : courses en duel ou en peloton, puis libre (freestyle) ; drapeaux locaux ; pas d'arrêt ni de radio d'équipe.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | arrêté (drapeau) | arrêté (drapeau) | conforme |
| Neutralisations (dirtlong) | jaune local | jaune local | conforme |
| Neutralisations (rx1) | jaune local | jaune local | conforme |
| Pénalités | en secondes | en secondes | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp heats race freestyle` | `fp heats race freestyle` | conforme |
| Silhouette, boîte de collision | monster · 5.2 × 3.6 m | 5.2 × 3.7 m | conforme : écarts 0.0 % et -2.7 % |
| Silhouette, maquette 3D | 5.11 × 3.42 m | 5.2 × 3.7 m | conforme : écarts -1.7 % et -7.6 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 110 km/h (+0.0 %) · accélération 4.5 s (-0.0 %) · freinage 40 m (-0.0 %) · adhérence 0.7 g (+0.0 %) | camion monstre (pneus de 1,7 m, suspension à 76 cm de course) | conforme |
| Affichage par défaut | spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (dirtlong) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Avant-course (rx1) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | crush | crush | conforme |
| Radio (dirtlong) | observateur d'ovale (trois de front, intérieur, extérieur), 21 messages vus | pas de radio | écart assumé : la radio du jeu est une aide (réglable de Silencieux à Complet) |
| Radio (rx1) | ingénieur (gauche, droite, écarts), 21 messages vus | pas de radio | écart assumé : la radio du jeu est une aide (réglable de Silencieux à Complet) |

## freg · fr

Formule régionale : départ arrêté, pénalités en secondes, pas de ravitaillement, course sprint à grille partiellement inversée.

| Point | Dans le jeu | Référence | Verdict |
|---|---|---|---|
| Départ | arrêté (feux) | arrêté (feux) | conforme |
| Neutralisations (vallon) | jaune local, voiture de sécurité virtuelle, voiture de sécurité | jaune local, voiture de sécurité virtuelle, voiture de sécurité | conforme |
| Pénalités | en secondes | en secondes | conforme |
| Ravitaillement | non | non | conforme |
| Règles propres | aucune | aucune | conforme |
| Week-end (manche normale) | `fp q:sess sprint race` | `fp q:sess sprint race` | conforme |
| Silhouette, boîte de collision | fr · 4.86 × 1.85 m | 4.86 × 1.85 m | conforme : écarts 0.0 % et 0.0 % |
| Silhouette, maquette 3D | 4.81 × 1.79 m | 4.86 × 1.85 m | conforme : écarts -1.0 % et -3.2 % (hors rétroviseurs, tolérance ±8 % : roues, ailerons, pare-chocs) |
| Performances (Réaliste) | vitesse maxi 255 km/h (-0.0 %) · accélération 3.6 s (-0.1 %) · freinage 30 m (-0.1 %) · adhérence 1.6 g (+0.0 %) | monoplace de formule régionale (moteur turbo de 1,8 L, châssis de 2018) | conforme |
| Affichage par défaut | speedfx, spd, gaps, dmg, tire, tower, mode, pos, lapNo, wx, minimap, spotL, relative | commun | conforme |
| Avant-course (vallon) | wx → grid → me · dernier plan : ton départ | ton départ | conforme |
| Célébration | podium | podium | conforme |
| Radio (vallon) | ingénieur (gauche, droite, écarts), 22 messages vus | ingénieur (gauche, droite, écarts) | conforme |

