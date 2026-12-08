# 07 · Interface, caméras, replay, son, musique

> Base : README (HUD à ta façon avec 5 préréglages, commandes tactiles déplaçables, vibrations par type, télémétrie, radio musicale 6 styles, caméras poursuite / capot / cockpit / TV / hélicoptère / rétroviseur / replay / photo, moteur V8 par catégorie, volumes séparés, commentateurs), `AUDIT_6.md` §7 et §11 (cockpit, rétroviseur, son), `AUDIT_7.md` (régie TV, replay, lecteurs d'écran).

## 1. Interface

### 1.1 Charte
- **Typographie** : Barlow et Barlow Condensed [DOC, licence OFL], conservées.
- **Palette** : une palette principale **sombre et chaude** (anthracite, orange sécurité, blanc crème) et une **palette de course** (couleurs de drapeaux, de gommes, de classes). Contraste conforme AA.
- **Icônes** : un jeu cohérent (drapeaux, pneus, carburant, batterie, DRS, voiture de sécurité, pénalité), en **tracés vectoriels** dessinés par le code.
- **Animations** : transitions courtes (150 à 250 ms), pas de rebond superflu ; désactivées si « Réduction des mouvements » [DOC].
- **Daltonisme** [DOC] : jamais de couleur seule.

### 1.2 Menus
| Élément | Je veux |
|---|---|
| **Fond** | **Scène 3D vivante** (paddock, stands, grille) rendue par le moteur, éclairage dépendant de l'heure réelle du joueur (un jeu lancé le soir ouvre un paddock au soir). Un seul décor à la fois. |
| **Cartes** | Grandes, avec **image** (voiture, circuit) et **résumé en une ligne**. |
| **Transition** | **Panoramique de caméra** entre écrans plutôt que changement sec (désactivable). |
| **Écran de chargement** [DOC : audit 7] | Plus beau : **vue du circuit** qui tourne, **fiche** (longueur, virages, record), **astuce du mentor**. |
| **Tutoriel** | Intégré au prologue (`02-histoire.md`). |

### 1.3 HUD en course
Les 5 préréglages (Classique, Essentiel, Minimal, Télé, Complet) [DOC] restent. Je veux **un HUD propre à chaque famille**, sélectionné par défaut :

| Famille | HUD par défaut |
|---|---|
| **Karting** | Minimal : vitesse, position, tours. Pas de rapport. |
| **Ovale** | **Spotter** (flèches « voiture à gauche / à droite »), **écart au meneur**, **drapeau** [DOC : flèches de l'observateur], **carburant**, **pneus**. |
| **Monoplace / GP** | **Écran de volant stylisé** : rapport, tours moteur (barre de LED), **delta**, **DRS**, **énergie**, **mode de moteur**. Classement relatif [DOC]. |
| **GT / Endurance** | **Temps de conduite**, **équipier**, **classes**, **trafic multi-classes** (couleurs). |
| **Terre** | **Poussière** (indicateur de visibilité), manches. |
| **Drift** | **Points de drift** [DOC], angle, ligne. |

Autres éléments :
- **Messages de course** : pénalités, drapeaux, appels radio, en bandeau **lisible** (taille réglable).
- **Compteur** : analogique ou numérique, au choix.
- **Minicarte** : tracé du circuit avec toutes les voitures, **secteurs colorés** ; option « minicarte rotative ».
- **Commandes tactiles déplaçables** [DOC] : conservées.
- **Accessibilité** : taille de l'affichage et du texte [DOC] ; **contraste élevé** (option).

### 1.4 Habillage télévisé
Option « Télé » [DOC] enrichie :
- **Tour de chronométrage** (liste des 10 premiers, écarts, **pastilles de gommes**) à gauche.
- **Barre d'information** : tours, drapeau, météo, heure.
- **Étiquettes de pilotes** au-dessus des voitures à l'écran (option).
- **Bandeau de duel** quand deux voitures sont à moins de 0,5 s : *« Dupont / Brandt · 0,32 s · 4 tours »*.
- **Écran de grille** : présentation des 10 premiers avec **portraits**.
- **Replay** avec **bandeau** (« Rediffusion »).
- **Marques** : **inventées** (D14).

## 2. Écrans de fin de course

| Écran | Je veux |
|---|---|
| **Podium** [DOC : 3D, confettis] | **Éclairage cinéma**, **voitures cabossées visibles** [DOC : audit 7], **portraits de pilotes** casque ôté, **caméra qui tourne**. |
| **Résultats** | Tableau animé, **tour le plus rapide** en violet, **gains**, **points**, **pénalités**. |
| **Télémétrie** [DOC] | Mise en page nettoyée, **comparaison avec le meilleur tour** en direct. |
| **Scène d'histoire** | Après la course, selon le chapitre. |

## 3. Caméras

### 3.1 Caméras du joueur
| Caméra | Je veux |
|---|---|
| **Poursuite** | Distance et hauteur selon la catégorie ; **ressort amorti** sur la voiture ; **inclinaison** en virage ; **élargissement du champ** à haute vitesse [DOC]. |
| **Capot** | **Vue sur l'aile avant**, **reflets** du capot ; vibration. |
| **Cockpit** [DOC] | **Hauteur des yeux du pilote** ; **tête qui tourne vers l'intérieur du virage** (jusqu'à ±12°) ; **mouvement de tête sous l'effet des g** (ressort lent) ; **volant et mains qui tournent** ; **cadre du pare-brise** visible ; **flou** des éléments proches. |
| **Embarquée sur le pilote** | Vue à l'épaule. |
| **Caméra de nez / de roll bar** | Pour monoplaces et prototypes. |
| **Rétroviseur** [DOC] | Rendu à **une image sur deux** [DOC : corrigé], résolution suffisante, **cadre sans reflet parasite**. |

### 3.2 Régie télé
- **Postes fixes** : **8 à 12 par circuit**, placés à la main dans les données (épingle, pont, sortie de tunnel, ligne droite des stands, grande courbe, tribune, bord de piste…).
- **Règles de choix** [DOC : audit 7] : suivre les **batailles** (deux voitures à moins d'une seconde), les **incidents**, le **meneur**, le **joueur** par défaut. **Plans de coupe** : 16 à 19 plans par minute au maximum [DOC] ; **pas de plan de moins de 2 s**.
- **Hélicoptère** : survol lent le long de la piste ; **drone** en chasse libre pour le replay.
- **Plan de dépassement** : le plan serre sur les deux voitures au moment du dépassement et ralentit légèrement.

### 3.3 Replay
- **Ralenti** (×0,5, ×0,25, ×0,1), **avance rapide**, **repères** sur la ligne de temps (dépassement, contact, incident).
- **Meilleurs moments** : après la course, un **montage de 30 s** (dépassements, accrochages, arrivée) sur la régie télé.
- **Export d'image** en mode Photo (`04-graphismes.md` §3).

## 4. Son

> Base : `CORRECTIONS_6.md` §8.4 (voiture la plus proche avec son moteur, Doppler, placement gauche / droite), README (moteur V8 par catégorie, pétarades, volumes séparés), `AUDIT_6.md` §11 (« un peloton de 30 voitures sonne comme une seule » avant correction).

Tous les sons sont **générés** (WebAudio) [DOC] : pas d'échantillons à fournir.

### 4.1 Moteurs
| Catégorie | Signature |
|---|---|
| **Karting** | 2 temps **aigu et nasal**, claquement à la décélération. |
| **Tondeuses** | Petit moteur **toussant**, cadence irrégulière. |
| **Ovales (stock-car, late models, camions)** | **V8 à plan croisé** : rythme irrégulier **« blub-blub »**, grave. |
| **Terre (sprint, midgets)** | **Moteur de course nerveux**, pas de silencieux, **sifflement de turbine** à haut régime. |
| **Legends** | **Moteur de moto** : montée très haute. |
| **Rétro** | **V8 à carburateurs** : grondement, ralenti irrégulier. |
| **GT** | **V8 ou 6 à plat**, bruit mécanique, **boîte séquentielle** audible. |
| **Prototypes / hypercars** | **V6 hybride**, **récupération** audible. |
| **Formule électrique** | **Sifflement d'onduleur** qui monte avec la vitesse. |
| **Grand Prix** | **Moteur hybride aigu**, coupures, **rafales** d'ondes. |
| **Drift** | **Coupure d'allumage** à chaque rapport, claquements. |
| **Rallycross** | **Turbo**, décharge de suralimentation. |
| **Monster truck** | **V8 grave** + **claquements de suspension**. |
| **Derby** | **Vieux moteur** avec cliquetis, **tôle** qui résonne. |

### 4.2 Plusieurs voitures
- **Voiture du joueur** : modèle complet (régime, charge, rapport, échappement).
- **Les 3 à 4 voitures les plus proches** : **chacune avec son moteur** et son **Doppler** [DOC pour la plus proche], **placées dans l'espace** (gauche / droite / devant / derrière).
- **Le reste du peloton** : **fond sonore** global, plus dense plus on en voit.

### 4.3 Surfaces et événements
| Son | Je veux |
|---|---|
| **Pneus** | **Cri de pneus** selon le glissement et la surface (asphalte, béton, terre, gravier, herbe, glace). |
| **Bordures** | **Rugissement** sur les vibreurs. |
| **Chocs** | Du **frottement** à l'**écrasement** : plus la vitesse relative est grande, plus le bruit est lourd. Pièces qui tombent. |
| **Vent** | **Souffle** qui augmente avec la vitesse, **plus fort en cabriolet / kart**. |
| **Pluie** | **Gouttes** sur la carrosserie / le casque ; **embruns** derrière les roues. |
| **Stands** | **Pistolets pneumatiques**, cric, voix, radios. |
| **Tribunes** | **Foule** qui monte quand une voiture passe devant ; **cris** aux dépassements ; **applaudissements** au damier. |

### 4.4 Espace sonore
| Zone | Réverbération |
|---|---|
| **Plein air** | Peu, avec écho lointain des tribunes. |
| **Tunnel** | **Longue**, métallique. |
| **Sous un pont** | **Courte** et nette. |
| **Stade fermé** | **Dense**, écho des gradins. |
| **Stands couverts** | Boîte moyenne. |
| **Forêt** | Étouffé, atténué par les arbres. |
- **Occlusion** : une voiture derrière un mur est **étouffée**.

### 4.5 Radio
- **Ingénieur / spotter** [DOC : radio et commentateurs] : phrases courtes, **mise en tonalité par situation** (calme, tendu, urgent).
- **Spotter d'ovale** : *« Libre à l'intérieur… voiture à l'extérieur… trois de front… »*.
- **Appels de stratégie** : *« Fenêtre d'arrêt ouverte dans 3 tours. Pluie dans 8 minutes. »*
- **Histoire** : voix de Sam, Gaston, Marcel, Inès pendant la course.
- Voix : **synthèse du navigateur** [DOC : la qualité varie]. Je veux une **voix de secours** (bip et texte) si aucune voix de qualité n'est disponible.

### 4.6 Musique
- **Radio musicale** [DOC : 6 styles, 6 stations + Mélange] conservée.
- **Thèmes d'histoire** générés : un **motif principal** (3 notes) décliné selon le chapitre (calme au kart, tendu en finale, solennel au gala), orchestré par le code (cordes, basses, percussions).
- **Mixage** : la musique **baisse** pendant la radio d'équipe et en cas d'incident.
- **Réglages** [DOC : volumes séparés] : moteur, effets, musique, voix, **ambiance** (nouvelle).

## 5. Retours haptiques [DOC : vibrations par type]
Conservés. J'ajoute : **vibrations de bordure** liées à la vitesse, **vibrations de sol** (gravier), **choc léger** à chaque passage de rapport en boîte manuelle.

## 6. Accessibilité

- Tout est atteignable au **clavier**, à la **manette** et au **toucher** [DOC].
- **Texte agrandissable**, **contraste élevé**, **sous-titres** pour la radio et les commentateurs (par défaut), **alertes visuelles** pour les alertes sonores (voiture à côté).
- **Descriptions** pour lecteurs d'écran sur chaque écran et chaque carte d'histoire.
- **Réduction des mouvements** : coupe les secousses de caméra, le grain, les transitions.
