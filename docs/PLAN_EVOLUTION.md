# Plan d'évolution d'OVALIA : histoire, réalisme, graphismes

> **Version détaillée (v3) : voir [`plan/README.md`](plan/README.md)** (8 documents : navigation, histoire, réalisme, graphismes, voitures, circuits, interface / son / caméras, feuille de route en 17 lots). Ce fichier-ci reste la **version courte**. En cas de désaccord entre les deux, **la v3 fait foi**. Changement notable de la v3 : le point D2 ci-dessous est remplacé (graphismes : bien meilleurs partout, assets fabriqués par mes soins, aucune obligation de fournir quoi que ce soit) et l'endurance devient une bifurcation de la voie Vitesse.

> **Base de ce plan.** Écrit à partir de la documentation seulement (`README.md` et les 11 fichiers de `docs/`). Le code n'a pas été ouvert. Tout ce qui dépend du code est marqué **« à confirmer en phase 0 »**. Les chiffres cités viennent des audits ; les valeurs « réelles » qui ne sont pas dans les audits sont marquées **« à sourcer »**.
>
> **Objectif demandé.** (1) Un mode Histoire qui a sa propre porte et qui contient les carrières ; (2) tout plus fidèle à la réalité ; (3) des graphismes qui sortent du look « arcade », sans que le propriétaire ait quoi que ce soit à fournir.

---

## 1. Décisions prises

| # | Décision | Qui | Modifiable ? |
|---|---|---|---|
| D1 | **Histoire** devient une porte de l'accueil à elle seule. **Carrières** disparaît de l'accueil et vit dans Histoire, derrière un bouton **Saison personnalisée**, qui ne compte pas dans l'histoire mais reste une vraie carrière. | Propriétaire | Non |
| D2 | **Graphismes : 100 % générés par le code**, aucun modèle ni texture téléchargé. Raisons : rien à fournir, aucune licence à vérifier, le jeu reste hors ligne et léger, le téléphone n'est pas pénalisé. | Claude (carte blanche) | Oui |
| D3 | Karting en **3 saisons** avant l'embranchement (X = 3). | Claude | Oui |
| D4 | L'embranchement est précédé d'une **mise en situation jouable** (pas d'un simple menu), puis d'une **question claire**. | Propriétaire + Claude | Texte de la question : à toi |
| D5 | L'histoire n'a **pas de « game over »** : un mauvais résultat donne une saison de rebond, jamais une impasse. | Claude | Oui |
| D6 | Dans l'histoire, **réalisme « Réaliste » par défaut**, aides disponibles. | Claude | Oui |
| D7 | Troisième voie **Endurance** prévue, construite en dernier (supprimable sans toucher au reste). | Claude | Oui |
| D8 | Tous les noms de personnes, d'équipes et de lieux sont **inventés** (comme pour les circuits actuels). | Claude | Oui |
| D9 | Une **Saison personnalisée** partage avec l'histoire : réglages, livrée, trophées, catégories débloquées. Elle ne partage **pas** : argent, réputation, licences, progression. | Claude | Oui |

---

## 2. Nouvelle navigation

### 2.1 Accueil

```
AVANT                              APRÈS
┌───────────────────────┐          ┌───────────────────────┐
│ Carrières             │          │ HISTOIRE              │  ← nouvelle porte, en premier
│ Course rapide         │    →     │ Course rapide         │
│ Réglages              │          │ Réglages              │
└───────────────────────┘          └───────────────────────┘
```

- **Entrée** reprend « la dernière partie jouée » : histoire ou saison personnalisée, selon la plus récente (aujourd'hui : « la dernière carrière »).
- Le tutoriel du premier lancement (5 étapes) est fondu dans le **prologue** de l'histoire. Il reste rejouable depuis Réglages › Général.

### 2.2 Intérieur de la porte Histoire

```
HISTOIRE
├── Reprendre mon histoire     (chapitre, saison, âge, place au championnat, rival)
├── Nouvelle histoire          (pilote, difficulté d'histoire)
├── Saison personnalisée       ← le bouton demandé
│     ├── Mes saisons          (liste actuelle des carrières : catégorie, saison, manche, classement)
│     ├── Nouvelle saison personnalisée   (écran de création actuel : catégorie, niveau 0–100,
│     │                                     longueur, règles, dégâts, mode manager seul…)
│     └── Bandeau permanent : « Cette saison ne compte pas dans ton histoire. »
└── Palmarès de l'histoire     (titres, rivalités, trophées gagnés dans l'histoire)
```

### 2.3 Ce que ça change ailleurs

- **Course rapide passe de 8 à 7 onglets** (Course, À deux, Contre-la-montre, Défi du jour, Défis de la semaine, Championnat, Éditeur). Cela règle deux défauts déjà notés : les onglets « Championnat » et « Histoire » dépassaient à droite sur téléphone (`AUDIT_4`) et le titre restait « COURSE RAPIDE » dans l'Histoire (`AUDIT_JOUEUR`).
- **L'ancienne histoire en 8 chapitres** (Course rapide › Histoire) : à confirmer en phase 0 si ses textes et son rival Téo Brandt sont réutilisés dans l'acte 1 ou conservés comme « Anciens chapitres ». **Aucune progression existante n'est perdue.**
- **Les défis, scénarios, école de pilotage et coupes** vivent aujourd'hui dans « Défi du jour » « en attendant de rejoindre les carrières » (README). Ils rejoignent l'histoire : l'école de pilotage devient les leçons de l'acte 1, les scénarios deviennent des épreuves annexes de chapitre.

### 2.4 Règles de la saison personnalisée

| Sujet | Règle |
|---|---|
| Fonctionnement | Identique à la carrière actuelle : une saison par catégorie, 3 divisions, argent, écurie, mode manager, fonder son écurie, retraite, Hall of Fame. |
| Progression de l'histoire | **Aucun effet**, ni dans un sens ni dans l'autre. |
| Argent, réputation, licences | **Séparés** de l'histoire (chaque carrière garde les siens, comme aujourd'hui). |
| Trophées, livrée, réglages, catégories débloquées | **Communs** (c'est déjà le cas entre carrières). |
| Déblocages venus de l'histoire | Arriver dans une catégorie dans l'histoire la **débloque** pour les saisons personnalisées. Les catégories verrouillées gardent leur cadenas et leur condition. |
| Nom affiché | « Saison personnalisée ». À distinguer du « Championnat sur mesure » de Course rapide (sans argent ni contrats). |
| Sauvegardes existantes | Toutes les carrières actuelles apparaissent dans « Mes saisons », intactes. Test obligatoire avec le corpus de sauvegardes hostiles de l'audit 1. |

---

## 3. Mode Histoire

### 3.1 Principe

Un seul pilote, un seul palmarès, une seule réputation, un fil narratif. L'histoire **ouvre les carrières existantes les unes après les autres** (la doc dit déjà : divisions, licences, offres d'écuries d'autres catégories, relève, Hall of Fame) et les relie par des scènes. Chaque saison d'histoire est une saison de carrière avec un objectif d'étape.

### 3.2 Personnages (noms provisoires, tous inventés)

| Rôle | Fonction dans l'histoire |
|---|---|
| **Le pilote** | Personnalisable (nom, nationalité, numéro, casque, combinaison : écran « Ton pilote » existant). |
| **Téo Brandt** | Le rival, déjà dans le jeu. Même club de karting. Il prend **l'autre voie** que toi après l'embranchement, et vous vous retrouvez dans une course spéciale. |
| **Le mentor** | Ancien pilote qui repère le joueur. Pose la question de l'embranchement. |
| **Le mécanicien / l'ingénieur** | Voix des réglages, de la stratégie, de la radio de course (la radio existe déjà). |
| **La famille** | Finance les deux premières saisons, puis les sponsors prennent le relais. |
| **L'agent** | Arrive au début de l'acte 2 : offres, contrats. |
| **La journaliste** | Branchée sur le réseau social et les conférences de presse existants. |

Les portraits sont générés par le code (visages stylisés, couleurs de casque et de livrée du joueur).

### 3.3 Chronologie

| Acte | Saison | Âge | Contenu | Briques existantes |
|---|---|---|---|---|
| **Prologue** | — | ≈ 12 | Une journée de kart de location. Apprentissage des commandes (remplace le tutoriel). | Tutoriel, Kartodrome des Tilleuls |
| **Acte 1 · Karting** | 1 · Kart de club | 12 | Même kart pour tous, 5 à 6 manches, école de pilotage, **licence C**. Objectif : top 5 au club et battre Téo 2 fois. | École, licences C/B/A, kartodromes |
| | 2 · Championnat régional | 13 | Kart plus rapide, gestion des pneus, premier sponsor local, **licence B**. Objectif : une victoire et un top 3. | Sponsors, objectifs de course |
| | 3 · Championnat national | 14 | Course de nuit, **épreuve sur glace** en hiver, **licence A**, tu es repéré. Objectif : titre ou deux victoires. | Docks de nuit, Lac Blanc, Valmont |
| **Embranchement** | fin de la saison 3 | 14–15 | Voir 3.5. | — |
| **Acte 2 · Les marches** | selon la voie | 15–20 | Voir 3.6. 1 à 2 saisons par catégorie. | 21 catégories, 3 divisions |
| **Acte 3 · Au sommet** | finale | 20+ | Saison finale de la voie, dernier duel avec Téo. | Phase finale, endurance finale |
| **Épilogue** | — | — | Titre, puis choix : continuer, fonder son écurie, prendre sa retraite. Relève, Hall of Fame. | Relève, Hall of Fame, écurie |

**Pour ta « deuxième saison habituelle » en karting**, la saison 2 est le passage en **classe supérieure** (Junior vers Senior) : c'est ce que fait un vrai karteur. Deux ajouts facultatifs, jouables entre les saisons :
- **Coupe d'hiver sur glace** (Kart sur glace du Lac Blanc, pneus cloutés) ;
- **Endurance en kart par relais** : une équipe de trois, un seul kart, des arrêts aux stands pour changer de pilote. Utilise les stands de karting existants et le mode manager.

### 3.4 Anatomie d'une saison d'histoire

1. **Scène d'ouverture** (cartes de dialogue de 3 à 6 lignes, 1 choix possible).
2. **Manches** (6 à 10), avec **scène avant** ou **après** certaines manches : un choix, une rencontre, un incident.
3. **Épreuve annexe** (déjà prévue : toutes les 3 manches, avec primes).
4. **Bilan de saison** : classement, objectif d'étape rempli ou non, offres reçues.
5. **Scène de transition** vers la saison suivante.

**Objectif d'étape rempli** : on passe à la suite avec une offre meilleure. **Non rempli** : **saison de rebond** (même catégorie, un an de plus, un budget réduit, un nouvel objectif). Jamais d'impasse (D5).

**Exemple de scène** (fin de saison 2). Avant la finale, Téo propose de rouler ensemble pour s'aspirer. Si tu acceptes, vos deux voitures s'entraident (les « coéquipiers qui s'entraident » existent déjà dans l'IA), mais Téo attend la pareille la saison suivante. Si tu refuses, il te le rappellera. Le choix ne bloque rien : il change la relation avec Téo et une scène plus tard.

### 3.5 L'embranchement

**Moment** : dernière manche de la saison 3 → gala de fin de saison.

1. **Deux invitations le même week-end** (une scène, puis deux mini-séances jouables de 5 minutes) :
   - **Essai en monoplace** sur un circuit routier : chrono, ingénieur de données, tours lancés, voiture seule.
   - **Soirée de short track sous les projecteurs** : manche en peloton serré, contacts, tribunes.
   Le joueur choisit **dans quel ordre** les vivre. Il peut faire les deux.
2. **Le jeu observe discrètement** : contacts, dépassements en peloton contre tours seuls, goût pour la nuit et les courses en groupe. Ces mesures servent à **pondérer** les offres reçues, jamais à imposer la voie.
3. **La question du mentor** : deux cartes, une par voie. Texte proposé (à adapter) : *« Qu'est-ce qui te fait vibrer : être à vingt centimètres du pare-chocs de trente voitures pendant des heures, ou être seul face au chrono, à la limite, à trois cents à l'heure ? »*
4. **Confirmation** : « Tu es sûr ? » avec rappel que changer de voie plus tard est possible (via une offre d'écurie d'une autre catégorie, licence exigée) mais coûte une saison de rebond.

### 3.6 Les voies

| Voie | Étapes (1 à 2 saisons chacune) | Dernier chapitre |
|---|---|---|
| **A · Ovale** | **Legends** (marche d'entrée réelle des ovales) → **Late models** → détour optionnel **terre** (Modifieds, Sprint cars) → **Camions** → **Stock-car** (3 divisions, manches, phase finale) | Finale sur le **Super-ovale géant**, duel avec Téo si celui-ci a choisi l'ovale ; sinon, course des retrouvailles |
| **B · Vitesse** | **Monoplace d'accès** (à créer, voir ci-dessous) → **Formule électrique** *ou* **GT / Prototypes** (choix) → **Grand Prix** | Saison de Grand Prix, finale |
| **C · Endurance** (D7, en dernier) | **GT** → **Prototypes** → **Hypercars** | Endurance finale (≈ 19 minutes dans le jeu actuel) |

**Monoplace d'accès.** Les listes de catégories des audits ne contiennent pas de petite monoplace entre le kart et le Grand Prix. À créer comme **variante bridée du Grand Prix** (moins de puissance, moins d'appui, pas de DRS). À confirmer en phase 0.

**Retrouvailles avec Téo.** Si Téo prend l'autre voie, une **coupe d'intersaison sur invitation** (le mécanisme existe) rassemble les deux. Le résultat change le dernier dialogue.

### 3.7 Systèmes

| Système | Fonctionnement |
|---|---|
| **Argent** | Fourni par la famille aux saisons 1 et 2, puis par les sponsors et l'écurie. Les prix s'échelonnent par catégorie (c'est déjà le cas). Pas de faillite (c'est déjà le cas). |
| **Réputation** (0–100) | Monte avec les résultats, les relations et les choix de presse. Débloque les offres. Descend si tu fais rouler des mauvaises saisons. |
| **Relations** | Trois jauges : Téo (respect / rivalité), le mentor (confiance), l'équipe (moral). Elles changent des scènes et des bonus modestes, jamais le déroulé principal. |
| **Difficulté d'histoire** | Découverte / Normal / Exigeant, qui fixent le niveau des IA (0–100, existant), les aides et les gains. L'**adaptation automatique** de la carrière (±2 %) reste active. |
| **Longueur des courses** | Elle monte avec l'histoire : 25 % de la distance réelle en kart, 50 % en acte 2, **100 %** en acte 3. L'option « % de la distance réelle » existe déjà. |
| **Points de reprise** | Une sauvegarde automatique au début de chaque chapitre. Un joueur qui rate un choix peut revenir à ce point. |
| **Plusieurs histoires** | Trois emplacements. |

### 3.8 Sauvegarde

- Un nouvel objet « histoire » **parent**, qui contient le pilote, la réputation, les relations, le chapitre, et **un lien vers la carrière-fille** en cours (la saison jouée est une carrière comme les autres).
- Version de format, tolérance aux données corrompues, copie de secours, export / import : mêmes garanties que les carrières actuelles.
- Les saisons personnalisées restent des carrières indépendantes (2.4).

### 3.9 Écriture et traduction

- Textes en **français et anglais** (la fonction `T()` existe), à écrire en même temps. Cela double le volume.
- Les textes sont **dans un seul fichier de données** par acte, pas dispersés dans le code. Contrôle automatique : aucune clé manquante en anglais (le test de couverture existe déjà).
- Lecteurs d'écran : chaque carte de dialogue est décrite, comme les boutons (audit 7).

### 3.10 Scènes sans assets

Chaque scène a un **décor 3D rendu par le moteur du jeu** (paddock au crépuscule, garage, gala), avec **ta voiture et ta livrée** dedans, une caméra qui bouge lentement, et les **portraits générés** (3.2). Aucune image à fournir.

---

## 4. Réalisme

### 4.1 Fiche de réalité par catégorie

Pour chaque catégorie, une **fiche** : masse, puissance, vitesse maximale, 0–100 km/h, g maximal en virage, freinage, durée réelle d'une course, nombre d'arrêts, carburant, pneus. Un **test automatique** refuse tout écart de plus de 10 % entre le jeu et la fiche. Les outils de simulation des audits servent de banc de mesure.

**Écarts déjà documentés (audit 6, §3.6)** :

| Catégorie | Dans le jeu | Réel (selon l'audit) |
|---|---|---|
| Camion monstre | 209 km/h | 100 à 110 km/h |
| Legends | 214 km/h | environ 160 km/h |
| Rétro (années 60–70) | 2,05 g en virage | environ 1 g |
| Stock-car | 0–100 en 2,9 s | environ 3,5 s |
| Camions | 241 km/h pour 2,2 t | « très haut » |
| Derby | 0–100 en 3,7 s | épaves plus lentes qu'une sportive |
| Grand Prix | 1,9 s au 0–100 ; 3,82 g | **à sourcer** (le 0–100 d'une vraie monoplace est plus long, et le g en virage plus élevé) |

Toutes les autres valeurs réelles sont **à sourcer** (règlements, fiches publiques) et inscrites dans la fiche avec leur source.

### 4.2 Voiture : le modèle physique

Ce que la doc dit déjà : carburant et masse, gommes, température, pression, aéro, vent, pluie, cercle d'adhérence, appui, dévers, pentes, freinage selon la surface. À confirmer en phase 0, point par point, ce qui est un **vrai modèle** et ce qui est un **réglage simplifié**. Ensuite :

- **Pneus** : courbe d'adhérence en fonction du glissement (un pic, puis une chute), **température optimale par gomme** avec une fenêtre étroite, usure non linéaire avec une **« falaise »** (la perte brutale de la fin), pression à chaud qui change la surface de contact.
- **Kart** : **pas de différentiel** (essieu arrière rigide), donc sous-virage et **roue intérieure arrière qui se soulève** dans les épingles, freins sur l'arrière. C'est un exemple de détail qui fait « kart » dès la première minute.
- **Ovale** : **décalage de pneus (stagger)**, **cales de ressort (wedge)**, pressions gauche / droite différentes. Le réglage devient un vrai métier.
- **Circuit** : carrossage, convergence, barres anti-roulis, appui, rapports de boîte, différentiel.
- **Freins** : température, perte d'efficacité si surchauffe (les disques rougissent déjà à l'écran : il manque l'effet sur le freinage).
- **Air sale** : une voiture qui suit de près perd de l'appui. À vérifier : l'aspiration existe, l'air sale est à confirmer.
- **Gommage de la piste** : une trajectoire noire apparaît et accroche davantage au fil des tours (et sert la piste visuellement, voir 5.2). Sur la terre : **ornières** qui se creusent.
- **Dégâts** : un aileron abîmé réduit l'appui, une suspension touchée dérègle l'alignement. À confirmer ce qui existe.

### 4.3 L'IA

| Chantier | Détail |
|---|---|
| **Ligne de course** | La plus grosse lacune ouverte (audit 6 §9 : « C'est un gros chantier. L'IA garde son couloir »). La ligne (corde, sortie large) est **calculée une fois à la construction du circuit**, donc elle marche aussi pour les circuits de l'éditeur. Elle dépend de la pluie (trajectoire qui sèche en premier). |
| **Personnalité** | Chaque IA a un style : attaquant, régulier, défenseur. Les erreurs sont humaines (frein bloqué, sortie large), pas aléatoires. |
| **Drapeau bleu et jaune** | La règle « rends la place » ne surveille que le joueur aujourd'hui. Étendre aux IA. |
| **Reproductibilité** | **79 appels au hasard** hors de la graine de course (audit 6) : une même graine ne redonne pas la même course. À corriger (utile pour déboguer et pour garder les histoires cohérentes). |

**Critères** : écart de tour IA / tour optimal calculé ; nombre de dépassements par course dans une fourchette réaliste ; moins de « trains » de voitures (audit 6 §2.3) ; **même graine = même course**.

### 4.4 Règles et format de week-end par série

| Série | Ajouts réalistes (à confirmer / à sourcer) |
|---|---|
| **Stock-car / ovales** | Tour de rattrapage pour les voitures doublées sous jaune ; qualifications d'un ou deux tours ; vitesse en voie des stands déjà là. |
| **Terre (Modifieds, Sprint cars, Midgets)** | Format vrai : **manches qualificatives → repêchage → finale A**. |
| **Grand Prix** | **Qualifications en 3 phases** (Q1, Q2, Q3 avec éliminations) ; **deux gommes obligatoires** ; pénalités en secondes ; tour de formation ; **parc fermé** (pas de changement de réglage après les qualifications). |
| **Endurance** | **Relais de pilotes**, temps de conduite maximal, plusieurs classes dans la même course (drapeau bleu pour les IA), nuit. |
| **Rallycross** | Manches → demi-finales → finale, avec le tour joker qui existe. |
| **Drift** | Passage seul noté (angle, ligne, style), puis duels en tandem. |
| **Karting** | Poids minimal pilote + kart (lest), pas de ravitaillement, départ en file indienne (existe). |
| **Arrêts aux stands** | Durées réalistes par série (**à sourcer**) : arrêt de roues sans ravitaillement en monoplace (quelques secondes), arrêt avec 4 pneus et plein en stock-car (plus de dix secondes). |

### 4.5 Environnement

- Pluie évolutive, **piste qui sèche d'abord sur la trajectoire** (existe), **température de piste** qui change l'usure et l'adhérence, vent (existe).
- **Évolution du grip** au fil du week-end (la piste se « gomme » : essais → qualifications → course).
- Jour et nuit sur une longue course (existe).

### 4.6 Son

Le moteur de la voiture la plus proche existe, avec l'effet Doppler (audit 6). Ensuite : 3 à 4 voitures proches ; bruit de pneus selon la surface ; sons de gravier et d'herbe ; mixage intérieur / extérieur selon la caméra ; ingénieur de course qui parle (écarts, stratégie).

### 4.7 Préréglage « Réaliste »

Un seul réglage qui regroupe des options existantes : 100 % de la distance, essais libres, qualifications, règles complètes, usure réaliste, **pas de rattrapage**, dégâts complets. Les aides (3 niveaux existants) restent disponibles.

### 4.8 Limite connue

Le réalisme augmente la difficulté. L'analyse joueur (`ANALYSE_JOUEUR.md`) montre qu'au clavier, sans aide, un bon pilote simulé **abandonne 4 fois sur 4** ; avec aide légère, 0 sur 4. Donc : réalisme par défaut dans l'histoire, **mais les aides restent** et le début de course protégé reste.

---

## 5. Graphismes : le « studio procédural »

### 5.1 Principes

- **Tout est produit par le code** (D2). Pas de modèle, pas de texture, pas de ciel importé.
- **Le gain vient de la lumière et des matières**, plus que du nombre de triangles.
- **Chaque effet est rattaché à un niveau graphique existant** (Ultra bas, Bas, Moyen, Haut, Hyper, Hyper Max). Le niveau le plus bas reste sous **71 500 triangles** (budget actuel). Le téléphone n'est pas pénalisé.
- **Plafond honnête** : sans modèles faits à la main, on vise un rendu de **simulation indépendante haut de gamme**, pas la photo d'un jeu à gros budget.

### 5.2 Lots

**G1 · Lumière** (le plus rentable)
- Matériaux physiques partout ; peinture de carrosserie avec **vernis**.
- **Ciel généré** par le code et converti en éclairage ambiant (un par heure : aube, jour, plein soleil, fin d'après-midi, crépuscule, nuit, couvert).
- **Ombres douces** qui suivent la voiture, ombre longue au soleil rasant.
- **Courbe de tons de type cinéma**, exposition réglée par ambiance.
- **Halo lumineux** des projecteurs de nuit, des disques de frein, des flammes d'échappement.
- **Occlusion ambiante** (Hyper et plus) et **rayons de lumière** au soleil bas.
- Exemple : fin d'après-midi, ombres longues, reflets du ciel sur le capot.

**G2 · Pistes et matières**
- **Asphalte en couches** : grain, réparations, fissures, joints.
- **Trajectoire de gomme** qui se forme au fil des tours (lié au gommage de 4.2).
- **Bordures peintes** usées, lignes blanches écaillées, taches d'huile devant les boxes, béton avec joints et traces de pneus.
- **Terre avec ornières** qui se creusent.
- **Herbe** en plans croisés qui bougent avec le vent, gravier, poussière.

**G3 · Voitures (« atelier de carrosserie »)**
- Chaque catégorie reçoit une **fiche de dimensions** (empattement, voies, hauteur) et des **profils** (vue de côté, de dessus, de face) dont le code tire une **carrosserie lissée** aux proportions correctes.
- Détails réalistes : lames, ailerons avec plaques latérales, diffuseur, rétroviseurs, radiateurs, feux émissifs.
- **Compatible avec l'éditeur de livrée et les dégâts** (le numéro et les logos suivent la tôle, audit 7). C'est le vrai risque technique.
- **Ordre** : Kart → Legends → Late model → Stock-car → monoplace d'accès → Grand Prix → GT / Prototypes → le reste.
- **Test automatique** : les dimensions de chaque voiture sont comparées à la fiche (écart de 3 % au plus).

**G4 · Environnements**
- Tribunes avec foule 3D en instances, arbres à 3 niveaux de détail, fenêtres éclairées la nuit, panneaux publicitaires de marques **inventées**, bâtiments de stands, grillages.
- **Nuages** en plans de bruit, trajectoire du soleil.

**G5 · Mise en scène**
- Habillage télévisé (tour, secteurs en couleur, écarts), replays au ralenti, présentation de la grille, caméra embarquée qui vibre selon la vitesse.
- Scènes d'histoire (3.10).

**G6 · Budget et contrôle**
- Un **budget par niveau** (appels de dessin, triangles, mémoire), mesuré à chaque lot avec les outils des audits.
- Le niveau **Auto** (test de performance + montée / descente automatique) décide, comme aujourd'hui.

### 5.3 Preuve

Chaque lot publie des **captures avant / après**, à angle et heure identiques, dans `docs/` (comme `audit-3`, `audit-5`, `audit-7`), avec les chiffres de performance.

---

## 6. Feuille de route

Tailles : **S** petit, **M** moyen, **L** gros, **XL** très gros. Aucune estimation en jours : elles dépendent de ce que la phase 0 trouve.

| Phase | Contenu | Taille | Critères de réussite |
|---|---|---|---|
| **0 · État des lieux du code** | Lire (avec le graphe de connaissances) : menus d'accueil, hub des carrières, histoire actuelle, sauvegarde, `T()`. Mesurer la **base** : fiche de réalité actuelle de chaque catégorie, fps, triangles. Lister ce qui est « vrai modèle » dans la physique. Décider si les menus et la carrière doivent être consolidés d'abord (audit 6 : « 85 fonctions remplacées 178 fois »). | M | Rapport `docs/ETAT_DES_LIEUX.md` ; liste des risques ; tous les « à confirmer » de ce plan levés. |
| **1 · Nouvelle navigation** | Accueil à 3 portes (Histoire / Course rapide / Réglages) ; hub Histoire ; **Saison personnalisée** ; Histoire retirée de Course rapide ; migration. Pas de nouveau contenu. | M | Toutes les carrières existantes retrouvées ; 433 boutons cliqués en FR et EN sans erreur (méthode audit 7) ; navigation au clavier ; Entrée reprend la bonne partie ; téléphone vérifié. |
| **2 · Fondations du réalisme** | Fiches de réalité + test automatique ; **préréglage Réaliste** ; hasard dans la graine (79 appels). | L | Tout écart de plus de 10 % corrigé ou justifié ; même graine = même course. |
| **3 · Histoire : moteur + prologue + acte 1** | Moteur de chapitres / scènes / choix ; sauvegarde « histoire » ; prologue ; **3 saisons de karting** ; modèle 3D du kart (G3) ; lumière des kartodromes (G1) ; sans différentiel (4.2). Tranche verticale complète. | XL | Une histoire de bout en bout jouée par le pilote simulé sans erreur ; rechargement à chaque point ; export / import ; FR / EN complets ; captures avant / après. |
| **4 · IA et physique** | Ligne de course ; personnalités ; pneus (courbe, température, falaise) ; air sale ; gommage ; drapeaux bleu et jaune pour l'IA. | XL | Critères de 4.3 ; 0 erreur sur les 201 courses du banc de l'audit 6, rejouées. |
| **5 · L'embranchement + voie Ovale** | Les deux mini-séances ; question du mentor ; confirmation ; Legends → Late models → terre → camions → stock-car ; formats de week-end ovale et terre. | XL | Embranchement testé dans les deux sens ; chaque étape jouable de bout en bout. |
| **6 · Voie Vitesse** | Monoplace d'accès ; Formule électrique ou GT / Prototypes ; Grand Prix ; qualifs en 3 phases, deux gommes, parc fermé. | XL | Idem. |
| **7 · Graphismes lot 2** | G1 généralisé, G2, G3 pour les autres catégories, G4, G5. Peut avancer **en parallèle** des phases 5 et 6. | XL | Budget par niveau tenu ; captures avant / après ; niveau 1 toujours sous 71 500 triangles. |
| **8 · Voie Endurance + épilogue** | GT → Prototypes → Hypercars ; relais pilotes, multi-classes ; épilogue ; relève dans l'histoire. | L | Histoire complète des trois voies. |
| **9 · Audit final** | Audit complet comme les précédents : 201+ courses, 6 carrières, 3 histoires, FR/EN, PC et téléphone, hors ligne, sauvegardes hostiles, mémoire. | L | Rapport `docs/AUDIT_8.md`. |

**Pourquoi cet ordre.**
- La phase 1 donne vite quelque chose de visible et de peu risqué.
- La phase 3 est une **tranche verticale** : le karting complet (histoire + réalisme + nouveau look) avant de multiplier par 21 catégories. Si le style ne te convient pas, on le sait tôt.
- Le kart est le modèle de voiture le plus simple, donc le meilleur banc d'essai de l'atelier de carrosserie.
- La phase 4 vient après la tranche pour ne pas figer l'équilibrage de l'histoire sur une IA qui va changer.

---

## 7. Méthode de travail

Ce qui se fait **sans toi** :
- Tout est vérifié automatiquement : navigateur sans écran (Chromium + Playwright), courses simulées, captures avant / après, comme dans les audits.
- À chaque lot : traductions FR / EN, liste de fichiers du service worker (`sw.js`), `node tools/sw-version.js` avant mise en ligne, rapport dans `docs/`, mise à jour du graphe de connaissances.
- Branche de développement : `claude/nascar-modernization-plan-cyctm0`. Aucune PR sans ta demande.

Ce qui **ne peut pas** se faire sans toi (le jeu n'a jamais été testé par un humain) :
- Jouer **quelques minutes sur un vrai appareil** à la fin des phases 3, 5, 6 : la sensation de conduite, les fps réels (mes mesures sont faites en rendu logiciel), la manette ou le volant, iOS. Ce n'est pas du travail : seulement « ça te plaît ou pas ».
- Valider le texte de la question de l'embranchement (3.5) et les noms provisoires (3.2).

---

## 8. Risques

| Risque | Gravité | Réponse |
|---|---|---|
| **Code en surcouches** (85 fonctions remplacées 178 fois). L'accueil, les carrières et la sauvegarde y sont probablement exposés. | Élevée | Phase 0 : mesurer. Si besoin, consolider **seulement** les menus et la carrière avant la phase 1. |
| **Voitures lissées incompatibles avec livrée et dégâts** | Élevée | Commencer par le kart. Test de dimensions et de suivi de la tôle dès le premier modèle. |
| **Réalisme trop dur** pour les joueurs sur clavier ou téléphone | Moyenne | Aides conservées, histoire « Découverte », début de course protégé. |
| **Volume d'écriture** (FR + EN) | Moyenne | Textes dans un seul fichier de données par acte ; couverture contrôlée par un test. |
| **Perte de sauvegardes** à la migration | Élevée | Corpus de sauvegardes hostiles de l'audit 1 ; copie de secours existante ; test avant chaque version. |
| **Poids du jeu** (hors ligne) | Moyenne | Tout est généré : peu de fichiers en plus. Liste du service worker contrôlée par l'outil existant. |
| **Équilibrage de l'IA** modifié par les phases 4 et 6 | Moyenne | Audit des 201 courses avant et après chaque phase. |

---

## 9. Ce qu'on ne sait pas encore (phase 0)

1. Ce que fait **l'histoire actuelle** (8 chapitres) et si elle se réutilise.
2. Comment les **carrières** sont stockées et si un objet parent « histoire » se branche proprement.
3. Quelle part de la physique est un **vrai modèle** (pneus, pression, aéro) et quelle part est un réglage.
4. S'il existe une **monoplace d'accès** utilisable.
5. Si l'**air sale** et les **ornières** existent déjà sous une autre forme.
6. Le **poids réel** de chaque niveau graphique sur de vrais appareils.
