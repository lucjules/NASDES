# 03 · Réalisme : physique, pneus, IA, règles, météo

> Base : README (Arcade / Simulation, carburant et masse, gommes, température, pression, aéro, vent, pluie), `AUDIT_6.md` (mesures par catégorie, IA sans ligne de course, 79 hasards hors graine), `CORRECTIONS_6.md` (cercle d'adhérence, appui, dévers, freinage par voiture, pénalités IA), `ANALYSE_JOUEUR.md` (aides). Ce qui est **[À CONFIRMER]** est à vérifier au lot 0 : je ne sais pas quelle part de chaque système est un modèle complet ou un réglage simplifié.

## 0. Principes

1. **Réalisme par couches** : on ajoute des phénomènes réels, jamais un seul curseur « réaliste ». Chacun a un nom, une mesure, un test.
2. **Une fiche de réalité par catégorie** : le jeu doit s'y conformer à ±10 %. Pas d'écart sans note.
3. **Le même modèle partout** : une voiture de kart et un Grand Prix utilisent le **même moteur physique** avec des paramètres différents, pas deux codes séparés.
4. **Réalisme ≠ difficulté** : l'ingénieur et les aides rendent le réalisme **lisible**. Un joueur qui ne règle rien doit pouvoir finir.
5. **Reproductible** : même graine, même course (79 appels au hasard à rattacher à la graine [DOC]).

## 1. Fiches de réalité

### 1.1 Contenu d'une fiche

Une fiche par catégorie et par modèle (Standard, Agile, Puissante [DOC]) :

| Champ | Mesure dans le jeu |
|---|---|
| Masse à vide, avec pilote, avec plein | Lue sur la voiture |
| Puissance, couple, régime de rupteur | Lus sur le moteur |
| Vitesse maximale (sur ligne droite, calme) | Banc de vitesse |
| 0–100 km/h, 0–200 km/h | Banc de départ |
| 100–0 km/h (distance et durée) | Banc de freinage, sec et mouillé |
| g latéral maximal (sec, mouillé) | Banc de cercle (rayon constant) |
| Appui à 200 km/h (kg) | Banc d'appui |
| Autonomie de carburant (km), de pneus (tours) | Banc de longue course |
| Temps d'un arrêt aux stands (4 pneus, plein) | Banc de stands |
| Dimensions (longueur, largeur, hauteur, empattement) | Maillage de la voiture |
| Durée et distance d'une vraie course | Calendrier |

### 1.2 Écarts déjà mesurés [DOC : `AUDIT_6.md` §3.6]

| Catégorie | Vitesse max | 0–100 | Virage | Écart connu | Je veux |
|---|---|---|---|---|---|
| Stock-car | 268 km/h | 2,9 s | 2,39 g | un vrai Cup fait environ 3,5 s au 0–100 | **0–100 ≈ 3,5 s**. La vitesse de pointe sur grand ovale est **à sourcer** (probablement plus haute que dans le jeu). |
| Camions | 241 km/h | 3,5 s | 2,27 g | « très haut pour 2,2 t » | Réduire l'accélération et le g (**à sourcer**). |
| Rétro | 236 km/h | 3,4 s | 2,05 g | « tient environ 1 g en vrai » | **Virage ≈ 1 g**, grosse inclinaison de caisse, freinage long. |
| Grand Prix | 348 km/h | 1,9 s | 3,82 g | « constant (voir 3.4) » | 0–100 plus long (traction limitée), **g latéral plus élevé en virage rapide grâce à l'appui** (**à sourcer** : la valeur dépend de la vitesse). |
| Monster truck | 209 km/h | 3,2 s | — | un vrai plafonne vers 100–110 km/h | **≈ 105 km/h**, suspension à long débattement, sauts. |
| Legends | 214 km/h | 3,1 s | — | un vrai plafonne vers 160 km/h | **≈ 160 km/h**. |
| Derby | — | 3,7 s | — | « plus rapide qu'une sportive » | 0–100 > 6 s. |
| Karting | 121 km/h | 4,2 s | — | « correct » [DOC] | Conserver. Ajouter le comportement sans différentiel (§5). |

Toutes les autres valeurs : **[À SOURCER]** au lot 2, à partir de règlements et fiches techniques publiques, avec la source écrite dans la fiche.

### 1.3 Banc de réalité

- Un **script** qui exécute tous les bancs de §1.1 sur toutes les catégories et produit un tableau « jeu / cible / écart ».
- **Refus automatique** : un écart de plus de 10 % sans note fait échouer la vérification du lot.
- Le tableau est publié dans `docs/` à chaque lot (comme les audits).

## 2. Pneus

### 2.1 Modèle voulu

| Phénomène | Je veux | Existant [DOC] |
|---|---|---|
| **Adhérence selon le glissement** | Une courbe avec un **pic** puis une **chute** (en latéral et en longitudinal), combinée dans un cercle (ou une ellipse) d'adhérence. | Cercle d'adhérence (audit 6) |
| **Sensibilité à la charge** | Plus la charge sur un pneu est grande, plus le coefficient d'adhérence **baisse** (loi réelle : doubler la charge ne double pas l'adhérence). Effet sur le transfert de charge et l'équilibre. | **[À CONFIRMER]** |
| **Température** | Une **fenêtre optimale** par gomme (étroite pour une gomme tendre, large pour une dure). Trop froid : glisse. Trop chaud : usure et perte d'adhérence. Température de **surface** et de **cœur** distinctes. | Température [DOC] |
| **Pression** | Pression à chaud ≠ pression à froid. Elle change la surface de contact et la température. | Pression [DOC] |
| **Usure** | **Non linéaire** : une perte lente, puis une **falaise**. Grainage (surface qui s'abîme si on glisse trop), cloques (si trop chaud). | Usure [DOC] |
| **Mouillé** | Adhérence liée à la profondeur d'eau ; **aquaplaning** au-delà d'une vitesse seuil selon le pneu ; pneus pluie qui chauffent à sec. | Pluie [DOC] |
| **Gommes** | Jeu de gommes par catégorie (voir §2.2). | Gommes au départ [DOC] |
| **Détails** | Pression qui baisse après crevaison lente ; **plats** après un blocage de roue ; **gommes détachées** quand on roule dessus (marbles). | Crevaisons [DOC] |

### 2.2 Gommes par famille

| Famille | Gommes |
|---|---|
| Karting | Slick sec ; pluie. |
| Ovale (asphalte) | **Gauche et droite différents** (stagger) ; une seule gomme de course par série. |
| Terre | Pneus à sculptures différentes selon la terre (dure, humide, poussiéreuse). |
| Grand Prix / Formule | Tendre, médium, dure, intermédiaire, pluie. Deux gommes **obligatoires** en course sèche. |
| GT / Prototypes | Slick (une ou deux duretés), pluie. |
| Rallycross | Mixte terre / asphalte. |
| Glace | Pneus cloutés. |
| Drift | Tendre à l'arrière (usure rapide). |

## 3. Aérodynamique

| Phénomène | Je veux |
|---|---|
| **Appui** | Il dépend de la vitesse (au carré), de la **hauteur de caisse**, de l'angle d'assiette (rake). Un aileron abîmé réduit l'appui [DOC : ailerons qui se détachent]. |
| **Traînée** | Aussi liée à l'angle d'aileron. Réglage d'aileron = compromis ligne droite / virage. |
| **Aspiration** | Déjà là (train de 4 voitures ≈ 2 % plus rapide [DOC]). Je veux : le **bénéfice à l'arrière** et le **malus à l'avant** (la voiture de tête est un peu freinée par ceux qui la suivent de très près). |
| **Air sale** | La voiture qui suit de près **perd de l'appui** à l'avant (sous-virage en virage rapide). Plus fort en monoplace qu'en stock-car. **[À CONFIRMER]** si cela existe. |
| **Aspiration latérale** | À côté d'une voiture, léger effet de succion. Utile sur ovale. |
| **Vent** | Déjà là [DOC]. Effet sur la direction et la vitesse. |
| **Effet de sol / porpoising** | Pas modélisé (hors périmètre). |

## 4. Châssis, suspension, charge

| Phénomène | Je veux |
|---|---|
| **Transfert de charge** | Latéral et longitudinal selon g, hauteur du centre de gravité, voie. |
| **Roulis** | Raideur de roulis répartie avant / arrière (réglage). Détermine **sous-virage / survirage** en régime établi. |
| **Débattement** | Amortissement et ressorts simplifiés : les bosses secouent [DOC] ; le karting n'a **pas de suspension**. |
| **Caisse** | Les voitures lourdes (Rétro, Camions, Derby) **roulent** visiblement. |
| **Dévers** | Déjà là [DOC] : la voiture est plaquée dans les virages relevés. |
| **Pentes** | Déjà là [DOC]. |
| **Sauts** | Déjà là [DOC] : monster trucks, rallycross, Boucle Sauvage. Atterrissage = dommage. |

## 5. Transmission, moteur, freins, énergie

### 5.1 Kart (exemple concret de ce que je veux)
- **Pas de différentiel** : l'essieu arrière est rigide. Conséquence : **sous-virage** en entrée, **roue arrière intérieure qui se soulève** dans les épingles, pas de traction pendant ce temps.
- **Frein arrière** (sur la plupart des classes) : freiner fort sur l'avant n'est pas possible ; la voiture peut partir en travers.
- **Moteur** : 2 temps ou 4 temps selon la classe, plage de régime étroite, **pas de marche arrière** (touche de repli).
- **Pilote plus lourd** : la masse totale compte dans l'accélération et le poids minimum.

### 5.2 Autres familles

| Famille | Je veux |
|---|---|
| **Boîte** | Rapports réels par catégorie (nombre, étagement) ; temps de passage ; rupteur [DOC] ; **embrayage au départ** (patinage, patine d'une roue). |
| **Différentiel** | Ouvert, autobloquant, bloqué, selon la famille (ovale : souvent bloqué ; GT : autobloquant ; rallycross : 4 roues motrices avec répartition). |
| **Moteur** | Courbe de couple par catégorie ; frein moteur ; **chauffe** et **casse** [DOC] avec fiabilité propre. |
| **Freins** | **Température** et **efficacité** (perte si trop chaud, ce que les disques qui rougissent illustrent déjà [DOC]) ; **répartition de freinage** réglable ; **ABS** présent ou absent selon la série. |
| **Énergie électrique** | Batterie, récupération au freinage, **mode attaque** (bouton ATTAQUE existe [DOC]) : plus de puissance pendant une durée limitée. |
| **Carburant** | Masse qui baisse [DOC] ; consommation selon l'allure ; **économie** possible en levant plus tôt [DOC]. |

### 5.3 Freinage et adhérence [DOC : audit 6]
Le freinage dépend déjà de la pluie, de la surface et des pneus. **Je veux ajouter** : l'effet des **températures de freins** et de la **répartition**.

## 6. Dégâts

| Partie | Effet voulu |
|---|---|
| **Aileron avant ou arrière** | Appui réduit. Perte visible (pièce qui pend, puis tombe). |
| **Carrosserie** | Traînée augmentée ; pièces détachées sur la piste [DOC]. |
| **Suspension** | **Convergence faussée** : la voiture tire d'un côté. Visible à l'écran (roue braquée). |
| **Radiateur** | **Surchauffe progressive** (vapeur [DOC]). |
| **Pneus** | Crevaison lente ou rapide [DOC]. |
| **Moteur** | Perte de puissance, fumée, casse. |
| **Roues** | Jante qui frotte, étincelles [DOC]. |
| **Cockpit** | Pare-brise fissuré (en tourisme), visière sale (monoplace, effet visuel). |

Détails visuels : voir `05-voitures.md` §3 (déformation de tôle, normal map de bosses, pièces détachées).

## 7. Réglages et ingénieur

### 7.1 Réglages par famille

| Famille | Réglages |
|---|---|
| **Karting** | Pression des pneus, hauteur du train arrière, largeur de voie arrière, pignon / couronne, position du siège. |
| **Ovale** | **Stagger** (diamètre des pneus arrière gauche et droit), **cales de ressort (wedge)**, pressions G / D, barre de poussée, rapport final, aileron arrière, carburant. |
| **Terre** | Pression, rapport, voie, aileron, carrossage, **gommes** (sculptures). |
| **Monoplace / Formule** | Appui avant / arrière, hauteur de caisse, raideur de ressorts, barres anti-roulis, carrossage, convergence, répartition de freinage, rapports, énergie. |
| **GT / Prototypes** | Idem + différentiel, électronique (anti-patinage si autorisé). |
| **Rallycross** | Garde au sol, rapports, différentiels, pression. |
| **Drift** | Angle de braquage, différentiel, rapports, pneus arrière. |

### 7.2 Ingénieur de piste (Sam)
- **Essais libres** [DOC] deviennent utiles : après 3 tours, Sam donne **un diagnostic** (*« sous-virage en entrée dans l'épingle 2 »*, *« patinage en sortie »*) et **une recommandation** (*« Mets 2 clics de convergence »*).
- **Un clic pour appliquer**. Le joueur peut ignorer.
- **Préréglages** : Qualification, Course, Pluie, Départ.
- **Réglages mémorisés par circuit**.
- **Courbe de décision** : plus le joueur a d'expérience (licence, réputation), moins Sam explique.

### 7.3 Niveau de détail
- **Débutant** : trois curseurs lisibles (**Stabilité**, **Vitesse de pointe**, **Agilité**) qui pilotent les réglages sous-jacents.
- **Avancé** : tous les réglages.

## 8. IA

### 8.1 La ligne de course (le plus grand chantier)

| Élément | Je veux |
|---|---|
| **Calcul** | À la construction du circuit, une **ligne idéale** (trajectoire de courbure minimale), puis un **profil de vitesse** (freinage anticipé et accélération) calculé avec les limites de la voiture (cercle d'adhérence, appui, puissance). Ça marche pour les circuits de l'éditeur, car il est analytique [DOC]. |
| **Lignes alternatives** | **Intérieure**, **extérieure**, **défensive**, **mouillée** (la trajectoire qui sèche d'abord [DOC]), **dégagée** (autour d'une épave). |
| **Application** | L'IA suit la ligne choisie, avec un **écart latéral** qui cède la place aux voitures voisines. |
| **Freinage** | Par voiture [DOC : fait], mais **sur la ligne**, pas sur un couloir. |

### 8.2 Comportement

| Situation | Je veux |
|---|---|
| **Suivre** | Garder une distance de sécurité dépendant de la vitesse. |
| **Attaquer** | Choisir un côté selon l'écart, la sortie du virage précédent, la ligne ; utiliser l'aspiration ; **ne pas se jeter** dans un trou qui se ferme. |
| **Défendre** | **Un seul changement de ligne** pour défendre (règle réelle) ; défense intérieure avant un freinage ; sortie large si on perd. |
| **À côté** | Laisser la largeur d'une voiture à l'extérieur quand on est côte à côte. |
| **Doubler un retardataire** | Passer sans gêner ; le retardataire s'écarte sous drapeau bleu. |
| **Stands** | Entrer selon la fenêtre d'arrêt [DOC], choisir la gomme [DOC], économiser le carburant [DOC]. |
| **Départ** | Variété de réactions ; pas de départ parfait pour tous. |

### 8.3 Erreurs et personnalités

| Élément | Je veux |
|---|---|
| **Modèle d'erreur** | La probabilité d'erreur monte avec la **pression** (attaqué de près, pneus usés, fin de course, pluie) et baisse avec le **talent**. |
| **Types** | Freinage trop tard (long), blocage de roue, sortie large, tête-à-queue, toucher un mur, rentrer trop vite aux stands. |
| **Personnalités** [DOC : pilotes à personnalité] | **Attaquant** (risque, erreurs), **régulier** (peu d'erreurs, moins rapide), **défenseur** (difficile à passer), **expert pluie**, **expert départ**, **fragile sous la pression**. Chaque pilote a 2 traits. |
| **Talent** | Compte vraiment : lien niveau / place déjà corrigé (de −0,02 à 0,33 [DOC]) ; objectif ≥ 0,5 après la ligne de course. |
| **Mémoire** | Rancunes [DOC], respect, alliances de coéquipier. |
| **Vieillissement** [DOC] | Les pilotes vieillissent, la forme baisse après 32 ans. |

### 8.4 Pas de rattrapage caché
- Le « rattrapage » de course rapide (+2,5 % de vitesse et d'accélération quand on est loin derrière [DOC]) devient **une option visible** « Coup de pouce », **désactivée** dans l'histoire et dans le préréglage Réaliste.

### 8.5 Métriques d'acceptation
| Mesure | Cible |
|---|---|
| Écart de tour IA / tour optimal calculé | ≤ 3 % pour un niveau 100, ≈ 8 % pour un niveau 50 |
| Dépassements par course | Fourchette par série (ovale, circuit, karting) **[À SOURCER]** |
| « Trains » de voitures (audit 6 §2.3) | Réduction mesurée |
| Même graine | Même résultat (écart nul sur 20 courses) |
| 201 courses du banc | 0 erreur |

## 9. Direction de course et règles

### 9.1 Drapeaux et pénalités
| Élément | Je veux | Existant |
|---|---|---|
| **Jaune local** | Zone précise, ralentir, pas de dépassement | [DOC] |
| **Voiture de sécurité virtuelle / réelle** | Selon la gravité et la série | [DOC] |
| **Drapeau bleu** | **Pour toutes les voitures** (IA aussi) : retardataire qui s'écarte dans les 3 virages, sinon pénalité | Joueur seul [DOC] |
| **Drapeau noir** | Disqualification ou **stop-and-go** pour infraction grave | À ajouter |
| **Drapeau rouge** | Arrêt de course (pluie violente, accident grave) avec procédure de reprise | À ajouter |
| **Pénalités en secondes** (Grand Prix) | +5 s, +10 s ajoutées au temps final | À ajouter |
| **Limites de piste** | Sortie de piste avec avantage : avertissement puis pénalité | Partiel [DOC : ligne jaune] |
| **Procédure de reprise** | Double file en ovale [DOC], file indienne en GP, voitures doublées qui se replacent selon la règle de la série | Partiel |
| **Messages des commissaires** | Texte clair (*« Pénalité de 5 secondes : sortie de piste, virage 4 »*) | Partiel |

### 9.2 Règles et format de week-end par série

| Série | Format voulu |
|---|---|
| **Karting** | Essais, qualifications, **préfinale** et finale selon la classe. **Poids minimum** pilote + kart (lest). Départ en file indienne [DOC]. |
| **Legends, Late models, Stock-car** | Essais, qualifications 1 tour, **manches** (stages) avec points [DOC], **prolongation** [DOC], retardataires qui **rattrapent** un tour sous jaune (règle de la série, au choix du réglage). **Spotter** sur la radio. |
| **Terre (Modifieds, Sprint, Midgets, Super-modifieds)** | **Manches qualificatives, repêchage, finale**, grille inversée partielle, **arrosage** de la piste. |
| **Camions** | Comme stock-car + **gestion des pneus** sur piste longue. |
| **Indy** | Qualifications **à plusieurs tours**, pneus, carburant, **appel de carburant** en drapeau jaune (ouvre les stands). |
| **Rétro** | Format simple : course unique. |
| **Grand Prix** | **Qualifications Q1 / Q2 / Q3** avec éliminations (cinq voitures éliminées en Q1 et en Q2 pour 20 voitures) ; **deux gommes** en course sèche ; **DRS** [DOC] à moins d'une seconde dans les zones ; **parc fermé** ; **tour de formation** ; **pénalités en secondes** ; voiture de sécurité avec rattrapage. |
| **Formule électrique** | **Attack mode** [DOC], gestion de l'énergie, courses courtes de ville. |
| **GT / Prototypes / Hypercars** | **Relais de pilotes**, **temps de conduite maximal**, **multi-classes** (drapeau bleu pour les rapides), nuit, arrêts à gros plein. |
| **Rallycross** | **Manches (heats), demi-finales, finale**, **tour joker** [DOC], départ au feu. |
| **Drift** | **Passage seul** noté (angle, ligne, style), puis **duels en tandem** [DOC : points de drift]. |
| **Tondeuses, Derby, Monster truck** | Format de fête : drapeau [DOC], points. |

### 9.3 Arrêts aux stands
- **Durées de référence** (à sourcer) : monoplace sans ravitaillement : quelques secondes ; stock-car 4 pneus + carburant : plus de dix secondes ; endurance : plusieurs dizaines de secondes avec plein.
- Le mini-jeu [DOC] reste, mais **la durée de l'arrêt bien exécuté** doit coller à ces références.

## 10. Météo et piste

| Phénomène | Je veux |
|---|---|
| **Pluie évolutive** | Intensité qui monte et baisse ; **prévisions** que l'ingénieur annonce avec une incertitude (*« 60 % de pluie dans 12 minutes »*). |
| **Humidité de piste** | Carte d'**humidité** le long de la piste (voir `04-graphismes.md`), séchage plus rapide sur la trajectoire. |
| **Température** | Piste et air, avec effet sur l'usure et l'adhérence. |
| **Évolution du grip** | La piste **se gomme** : grip qui monte pendant un week-end, puis plateau. Sur terre : **ornières**. |
| **Débris et poussière** | Particules sur la piste, **marbles** (gommes qui se détachent) en dehors de la trajectoire. |
| **Vent** | Déjà là. |
| **Jour / nuit** | Déjà là [DOC]. Cycle **accéléré** en endurance. |
| **Neige / glace** | Lac Gelé, Lac Blanc [DOC] : adhérence très basse, neige qui tombe. |

## 11. Aides et accessibilité du réalisme

- Aides à la conduite [DOC] : **conservées** et **mieux expliquées**.
- **Préréglage Réaliste** : 100 % de la distance, essais libres, qualifications, règles complètes, usure réaliste, **sans coup de pouce**, dégâts complets.
- **Préréglage Simulation** : idem + aides coupées.
- **Préréglage Arcade** : toujours là.
- **Clavier** : la direction à deux états reste difficile (4 abandons sur 4 sans aide [DOC]). Je veux une **direction lissée** (déjà en option [DOC]) **activée par défaut** en clavier dans l'histoire.

## 12. Vérification

| Contrôle | Méthode |
|---|---|
| Banc de réalité | Script de §1.3 |
| 201 courses | Banc de l'audit 6, rejoué avant / après chaque lot |
| Même graine | 20 courses jouées deux fois |
| IA | Métriques de §8.5 |
| Sensation de conduite | Pilote simulé (clavier, volant) comme `ANALYSE_JOUEUR.md` + **[À TOI]** quelques minutes à la fin du lot 5 |
| Équilibrage | Courbes de talent par catégorie (audit 6 §2.4 : le même pilote ne doit plus gagner tout dans une catégorie et rien dans une autre) |
