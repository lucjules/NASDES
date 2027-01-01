# Plan de refonte « OVALIA façon F1 / NASCAR »

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


Plan établi à partir des choix du propriétaire du projet (questionnaire du 13 décembre 2026), des analyses `docs/ANALYSE_CODE.md` et `docs/ANALYSE_OUTILLEE.md`, et de recherches sur F1 25, NASCAR 25, NASCAR Heat 5, iRacing et les jeux de voiture Roblox.
Le prompt prêt à coller pour lancer le travail est dans `docs/PROMPT_REFONTE.md`.

---

## 1. Décisions du propriétaire

| Sujet | Choix |
|---|---|
| Direction | **Course sérieuse façon F1 / NASCAR** : réalisme, présentation télé, stratégie |
| Remaniement | **Refonte profonde** autorisée : menus, HUD, carrière et modes peuvent être refaits, fusionnés ou retirés |
| Appareil | **PC d'abord** (clavier, manette, volant) ; le téléphone suit avec une version compacte |
| Classement en course | **Tous les pilotes** + **fenêtre « autour de moi »** façon iRacing |
| Carrière | **Pilote uniquement** (façon Driver Career de F1) |
| Présentation | **Avant-course télé**, **podium et célébration**, **spotter et ingénieur radio**, **ralentis et temps forts** |
| Idée Roblox gardée | **Garage et personnalisation** |
| En ligne | **Non, tout hors ligne** |
| Disciplines | **Les 22 restent**, chacune plus fidèle |
| Week-end | **Format réel de chaque série**, chaque séance pouvant être sautée ou raccourcie |
| Graphismes | **Plus réalistes**, toujours sans fichiers lourds à télécharger |
| Histoire | **Fondue dans la carrière** (plus de mode à part) |
| Gestion en course | **Stratégie et arrêts**, **énergie et moteur**, **état de la voiture** (écran multifonction) |
| Menus | **Façon F1 25** : accueil avec la voiture en 3D, tuiles, navigation à la manette |
| Adversaires | **Plus humains** : styles, erreurs crédibles, attaque et défense visibles |
| Forme du plan | Ce document + un prompt |

### Décisions prises par défaut (à contredire si besoin)

1. **Aucun nom réel** : séries, pilotes, équipes, circuits et marques restent inventés (règle déjà appliquée par le projet, voir `js/05m-reel.js`). On copie les **formats, règles et ambiances**, pas les noms, logos ni livrées réelles.
2. **Mode propriétaire d'écurie, mode manager et « fonder ton écurie » retirés de la carrière** (choix « pilote uniquement »). Les sauvegardes existantes sont converties (voir lot R5). Retraite, palmarès et Hall of Fame restent, comme fin de carrière.
3. **Règlement de référence** : monoplaces de Grand Prix au **règlement 2025** (DRS, points 25-18-15-12-10-8-6-4-2-1 sans point du meilleur tour), stock-cars au **format Cup récent** (manches avec points, phase finale à élimination). Les détails changeant d'une année à l'autre sont **revérifiés au début du lot concerné**.
4. **Codes de livrée à copier-coller** (sans serveur) : inclus dans le lot Garage, compatibles avec le « tout hors ligne ».
5. **Pas de bandeau défilant NASCAR** (non retenu) ; il pourra devenir un préréglage d'affichage plus tard.
6. **Écran partagé, contre-la-montre, défis du jour/semaine, éditeur de circuits** : gardés, réhabillés au nouveau style de menus.

---

## 2. Références : ce qu'on en retient

**F1 25.** Le mode My Team 2.0, où le joueur devient propriétaire, gère 2 pilotes et améliore le QG, est la grosse nouveauté ; le Driver Career change peu (reconnaissance auprès des équipes, académies, R&D liée au classement, contrats). Le récit Braking Point 3 est salué. La radio permet de choisir une question dans un menu (écart devant, coéquipier, météo), à la voix sur PC. Le MFD règle à chaud la répartition de freinage, la stratégie, les modes. Plus gros volume de commentaires et de scènes « pour que chaque week-end ressemble à une retransmission ».
→ On prend : Driver Career (reconnaissance, académies, R&D par points, coéquipier rival), MFD, menu radio, présentation télé, menus F1.

**NASCAR 25 (iRacing Studios).** Carrière d'un petit atelier régional jusqu'à l'élite, réputation qui influence les contrats, rivaux qui réagissent à ton comportement, sponsors dont le ton suit les résultats, médias qui commentent après la course. Critiques : trop « liste de cases à cocher », réputation trop lente, création de pilote pauvre, bugs.
→ On prend : l'échelle des séries de stock-car, la réputation et les rivaux réactifs ; on évite la progression trop lente et la carrière en liste de cases.

**NASCAR Heat 5.** Carrière jusqu'à la série reine, statistiques de carrière détaillées, séance d'essais sans IA pour régler la voiture.
→ On prend : statistiques par saison, séance d'essais libres seul en piste.

**iRacing.** « Boîte noire relative » (touche F3) : les voitures autour de toi avec l'écart relatif réel ; spotter automatique qui annonce les voitures à côté et, depuis 2023, des messages de course plus nombreux, réglables par niveau de bavardage.
→ On prend : la fenêtre relative, le spotter généralisé, le niveau de bavardage réglable.

**Retransmissions télé.** Colonne de classement fixe à gauche (position, pilote, couleur d'équipe, gomme), mise en avant de la bagarre à l'écran, voile sombre derrière les graphismes pour la lisibilité. Les fans réclament dans les jeux un classement complet de la séance.
→ Colonne complète, surlignage des bagarres, voile de lisibilité.

**Roblox (Driving Empire et autres).** On roule tout de suite, le garage à compléter est le moteur à long terme, la personnalisation (peinture, jantes, kits, covering, néons) est le cœur social.
→ Seulement le garage et la personnalisation, débloquée par la carrière.

---

## 3. Règles de travail (valables pour tous les lots)

- Un **lot** se termine par : critères de réussite vérifiés, un rapport `docs/refonte/Rx.md` (chiffres et captures avant/après), `graphify update .`, un commit poussé sur la branche de développement.
- **Avant chaque lot** : relancer les bancs de `tools/harness/` concernés pour une mesure « avant ». **Après** : les relancer ; aucune régression de `races.js` (0 erreur), `determinism.js` (courses identiques), `real-bench.js` (pas de nouvel écart > 10 %).
- **Textes en deux langues** : `T('français')` + traduction dans `js/00b-lang-en.js` ou `js/00c-lang-en-2027.js`.
- **Sauvegarde** : tout changement de structure passe par une **migration** dans `js/12-save.js` (version de sauvegarde incrémentée, ancienne sauvegarde convertie, jamais effacée). Tester avec une sauvegarde v3 réelle avant/après.
- **PWA** : tout nouveau fichier est ajouté à la liste de `sw.js` et la version recalculée (`node tools/sw-version.js`).
- **Architecture** : le jeu s'étend aujourd'hui par 277 surcouches de `Game` (`startRace` en a 27). Toute zone **refaite** est réécrite proprement en un seul endroit ; on **retire** les surcouches remplacées au lieu d'en ajouter une de plus.
- **Performance** : budget par niveau graphique mesuré avec l'instrumentation WebGL décrite dans `docs/OUTILS.md` ; pas de régression de plus de 10 % des appels de dessin ou du temps CPU par image à niveau égal, sauf si le lot l'annonce.
- **PC d'abord** : chaque écran est utilisable entièrement au clavier et à la manette (focus visible, LB/RB pour les onglets, A/B pour valider/retour) ; le tactile reste fonctionnel.

---

## 4. Vue d'ensemble des lots

| Lot | Titre | Taille | Dépend de |
|---|---|---|---|
| **R0** | Socle : mesures de départ, sauvegarde v4, nettoyage des surcouches, 2 gains CPU | L | — |
| **R1** | Classement complet et fenêtre « autour de moi » | M | R0 |
| **R2** | Écran multifonction : stratégie, énergie, état de la voiture | L | R0 |
| **R3** | Radio : spotter pour toutes les séries et ingénieur à questions | L | R2 |
| **R4** | Week-end au format réel de chaque série | XL | R0 |
| **R5** | Carrière pilote (façon Driver Career) | XL | R4 |
| **R6** | Histoire fondue dans la carrière | L | R5 |
| **R7** | Menus et accueil façon F1 25 | XL | R5 |
| **R8** | Avant-course télé et habillage de retransmission | L | R1, R4 |
| **R9** | Podium, célébrations et résultats télé | L | R8 |
| **R10** | Ralentis et temps forts | M | R8 |
| **R11** | Garage et personnalisation | L | R7 |
| **R12** | Graphismes plus réalistes : voitures, stands, foule | XL | R0 |
| **R13** | Adversaires plus humains | XL | R0 |
| **R14** | Fidélité des 22 disciplines | XL | R4, R12, R13 |
| **R15** | Performance et robustesse | M | R12 |
| **R16** | Audit final | L | tous |

**Ordre conseillé** : R0 → R1 → R2 → R3 → R4 → R5 → R6 → R7 → R8 → R9 → R10 → R11 → R12 → R13 → R14 → R15 → R16.
**Parallélisable** : R12 et R13 peuvent avancer dès R0 (fichiers différents) ; R1 et R2 aussi.

---

## 5. Détail des lots

### R0 · Socle de la refonte (L)
**But** : pouvoir refaire de gros morceaux sans casser le reste.
- Mesures « avant » de tous les bancs (`races.js`, `determinism.js`, `real-bench.js`, `ai-bench.js`, `shots.js`), plus instrumentation WebGL et profil CPU (`docs/OUTILS.md`), rangées dans `docs/refonte/R0-avant/`.
- **Sauvegarde v4** : structure prête pour la carrière pilote (contrat, reconnaissance par équipe, points de développement, garage cosmétique), migration v3 → v4 testée sur des sauvegardes réelles (carrière propriétaire, histoire en cours, carrière manager).
- **Cartographie des surcouches** des méthodes qui seront refaites (`startRace`, `update`, `updateHud`, `drawTower`, `drawResults`, `resultsBack`, `render`) avec ast-grep ; pour chaque surcouche : ce qu'elle fait, à quel lot elle sera absorbée.
- **Deux gains CPU mesurés dans `ANALYSE_OUTILLEE.md`** : index spatial pour `Track.project` (13 % du temps CPU par image), mise en cache du résultat de `matchMedia` dans `Gfx.touch()` (10 %).
**Réussite** : migration v3 → v4 sans perte sur 5 sauvegardes de test ; `Track.project` + `matchMedia` divisés par au moins 4 dans le profil ; bancs identiques à « avant ».

### R1 · Classement complet et fenêtre « autour de moi » (M)
Aujourd'hui `drawTower` (`js/15-game.js:1287`) montre les 7 premiers + rival + joueur, avec l'écart au leader seulement.
- **Colonne complète** façon télé F1, à gauche : **tous les pilotes** (16 à 30). Colonnes : position, flèche de gain/perte depuis le départ, couleur d'équipe, numéro et abréviation, écart (**au leader** ou **intervalle avec la voiture de devant**, bascule par touche), gomme et âge du train, nombre d'arrêts, pénalité en cours, meilleur tour en violet, tours de retard, abandon grisé. Si la hauteur manque : rangées compactées autour du joueur, avec le haut du classement toujours visible.
- **Fenêtre relative** façon iRacing : 3 voitures devant, 3 derrière **en position sur la piste** (pas au classement), écart relatif en secondes, couleur selon qu'elles sont un tour devant, dans ton tour ou un tour derrière.
- **Classement plein écran** sur une touche maintenue (Tab / bouton Vue) : toutes les colonnes, tours, meilleurs tours, secteurs.
- Intégration à l'éditeur d'affichage existant (`HUD_PRESETS`, `js/15u-ui3.js`) : préréglages « Télé F1 », « Ovale » et « Minimal » mis à jour ; version compacte sur téléphone.
**Réussite** : 30 voitures lisibles en 1080p sans chevauchement ; mise à jour ≤ 4 fois par seconde sans coût CPU mesurable (> 0,2 ms par image) ; capture de chaque préréglage.

### R2 · Écran multifonction (MFD) (L)
Façon MFD de F1 25, ouvert par une touche (croix de la manette), naviguable sans lâcher le volant, en 3 pages :
- **Stratégie et arrêts** : plans A/B/C proposés par l'ingénieur (gommes, tours d'arrêt, carburant), modifiables en roulant ; préparation du prochain arrêt (gommes, carburant, réparation d'aileron, réglage d'aileron/de voie selon la série) ; fenêtre d'arrêt et estimation de position à la sortie. S'appuie sur `js/15zj-strategie.js` et `js/07-pit.js`.
- **Énergie et moteur** (seulement pour les séries concernées) : mode moteur, mélange carburant, déploiement d'énergie hybride (Hypercars, Formule électrique, Grand Prix), DRS en zones avec détection à 1 s (Grand Prix), mode attaque (Formule électrique, existant dans `js/15zv-voie-vitesse.js`).
- **État de la voiture** : 4 pneus (usure, température surface/cœur, pression), dégâts par pièce (aileron avant/arrière, fond, suspension, moteur, boîte), répartition de freinage réglable, différentiel si la série l'autorise.
**Réussite** : toutes les actions faisables au clavier et à la manette en course ; effets visibles dans la physique (`real-bench.js` inchangé hors effets voulus) ; IA soumise aux mêmes règles (DRS, énergie).

### R3 · Radio : spotter et ingénieur (L)
- **Spotter pour toutes les séries** (aujourd'hui seulement sur ovale, `js/14b-audio2.js`) : voiture à gauche/droite, trois de front, dégagé, accident devant, drapeaux, drapeau bleu, écart à chaque tour sur demande.
- **Ingénieur** (Sam existe déjà, `js/15zs-ingenieur.js`) : **menu radio** avec questions (écart devant/derrière, état des pneus, météo à venir, plan de stratégie, rythme du coéquipier, dégâts), annonces de fenêtre d'arrêt, alertes (pneu qui chauffe, carburant).
- Voix par synthèse vocale (déjà utilisée), filtre « radio » (WebAudio), **niveau de bavardage** réglable (silencieux, essentiel, complet), file d'attente pour ne jamais parler en même temps.
**Réussite** : aucune annonce qui se chevauche ; aucune annonce fausse sur 10 courses du banc (contrôle par journal des annonces) ; les deux langues.

### R4 · Week-end au format réel de chaque série (XL)
Un **tableau de formats par discipline** (données, sans code de jeu) et un moteur de week-end qui le lit. Toute séance peut être **jouée, raccourcie ou simulée**.
- **Grand Prix** : essais libres 1 à 3, qualifs Q1/Q2/Q3 à élimination (seuils selon la taille du plateau), parc fermé, course ; week-end sprint (qualifs sprint, sprint aux points des 8 premiers, puis qualifs et course) ; obligation de 2 gommes sèches différentes ; pénalités de grille.
- **Stock-car et séries d'ovale** : essais, qualifs à un tour en deux rondes sur ovale, en groupes sur routier ; **manches avec points** des 10 premiers ; voiture repêchée, prolongation (existants) ; **phase finale à élimination** sur la fin de saison.
- **Monoplaces d'ovale, GT, prototypes, Hypercars** : formats propres (qualifs à plusieurs groupes, course d'endurance avec relais et plusieurs catégories sur la piste quand la série l'a).
- **Karting** : manches qualificatives, préfinale, finale. **Terre** : manches, repêchage, finale. **Drift** : qualifs notées puis duels. **Derby, tondeuses, monster trucks** : formats d'épreuve propres (survie, manches, freestyle noté).
- Reprend `js/15o-rules2.js` (qualifs à élimination, week-end sprint) et `js/15n-race.js` (départs) en un seul moteur de week-end ; retire les surcouches de `startRace` qui faisaient cela.
**Réussite** : pour chaque discipline, un week-end complet joué par le banc en pilote automatique sans erreur ; points et classements conformes au tableau (test automatique sur un week-end simulé).

### R5 · Carrière pilote façon Driver Career (XL)
- **Départ** : on choisit une **échelle** (monoplaces : karting → formule régionale → … → Grand Prix ; ovale : late models → camions → stock-car élite ; endurance : GT → prototypes → Hypercars ; terre ; etc.) et un **point d'entrée** selon la difficulté.
- **Contrat** : durée, salaire, statut (1er ou 2e pilote), objectifs d'équipe ; **reconnaissance auprès de chaque équipe** qui monte avec les résultats et ouvre les offres (académies façon F1 25).
- **Coéquipier rival** : comparaison qualifs/courses, ordres d'équipe, influence sur le statut.
- **Développement de la voiture** par **points de développement** gagnés en essais (programmes d'essais : rythme course, gestion des pneus, qualification) et dépensés dans l'arbre technologique de l'équipe (`js/13f-career4.js`, adapté au pilote qui ne paie plus).
- **Réputation, médias et rivaux réactifs** façon NASCAR 25 : interviews (existantes), presse après la course, rivaux qui se souviennent des contacts.
- **Statistiques de carrière** par saison et totales.
- **Retirés** : propriétaire d'écurie, mode manager, achat de voitures, dette. **Conversion des sauvegardes** : un joueur propriétaire devient pilote sous contrat de son ancienne écurie (qui devient une équipe IA) ; argent converti en réputation et cosmétiques.
- On évite le défaut reproché à NASCAR 25 : progression trop lente → une saison doit pouvoir ouvrir une offre d'échelon supérieur si les résultats suivent.
**Réussite** : une carrière simulée de 5 saisons par le banc sans erreur ; montée d'un échelon atteignable en 1 à 2 saisons avec de bons résultats ; migration des 5 sauvegardes de test.

### R6 · Histoire fondue dans la carrière (L)
L'histoire est déjà jouée comme des carrières (`js/15zq-histoire.js`). On retire la **porte Histoire** et on transforme les actes (karting, voies ovale / vitesse / endurance, embranchement, épilogue) en **événements de carrière** : personnages récurrents (Sam l'ingénieur, rivaux, mentor), scènes à choix déclenchées par des jalons (première victoire, premier contrat, conflit avec le coéquipier, blessure ou mauvaise passe), trophées gardés.
**Réussite** : les sauvegardes d'histoire en cours deviennent des carrières avec leurs choix conservés ; chaque scène de l'acte 1 apparaît au moins une fois dans une carrière karting simulée.

### R7 · Menus et accueil façon F1 25 (XL)
- **Accueil** : ta voiture en 3D dans un garage éclairé, tuiles (Carrière, Course rapide, Contre-la-montre, Défis, Garage, Réglages), dernier progrès de carrière mis en avant, « Continuer » en premier.
- **QG de carrière** : calendrier, prochain week-end, développement, contrat et reconnaissance, messages, classements, statistiques.
- **Navigation manette d'abord** : focus visible, LB/RB entre onglets, A/B, info-bulles de commandes en bas d'écran (icônes clavier ou manette selon le dernier appareil utilisé) ; transitions animées courtes.
- **Réorganisation** : supprimer les écrans en double, regrouper les réglages (Affichage, Commandes, Son, Graphismes, Aides, Accessibilité).
**Réussite** : `tools/harness/ui.js` sans erreur ni bouton sans nom ; tout le jeu parcourable sans souris ; temps d'ouverture de l'accueil ≤ celui d'avant.

### R8 · Avant-course télé et habillage de retransmission (L)
- **Avant-course** (passable d'un appui) : survol du circuit (caméras hélico existantes), carte météo et état de piste, grille animée avec numéros et noms, plans de caméra sur la grille, ordre de démarrage des moteurs pour les séries d'ovale, tour de formation ou de lancement (existants).
- **Habillage en course** : bandeaux « bagarre pour la 3e place · 0,4 s », chrono d'arrêt aux stands, meilleur tour, fin de manche, pénalités, drapeaux ; mise en avant dans la colonne de la bagarre filmée ; voile de lisibilité.
- **Caméra télé** en option pendant la course (vue du spectateur) et pendant les neutralisations.
**Réussite** : avant-course ≤ 25 s et passable ; aucun bandeau ne masque la colonne ou la fenêtre relative ; captures dans 3 disciplines.

### R9 · Podium, célébrations et résultats télé (L)
- **Par discipline** : podium à 3 marches avec trophées et pluie de champagne (Grand Prix, GT, prototypes, karting) ; **burnout puis allée de la victoire** avec confettis (stock-car, camions, terre) ; tradition propre inventée pour les monoplaces d'ovale ; podium par catégorie en endurance ; célébrations décalées pour derby, tondeuses, monster trucks.
- **Écran de résultats** façon télé : classement complet, écarts, meilleur tour, points, **mouvement au championnat** (flèches), pilote du jour.
- S'appuie sur le podium existant (`js/15zf-extras.js`) ; remplace les surcouches de `drawResults`.
**Réussite** : une célébration différente par famille de séries, passable ; aucun gel d'image (> 100 ms) à l'arrivée.

### R10 · Ralentis et temps forts (M)
- Détection automatique : dépassements, contacts, accidents, arrivées serrées, records.
- **Ralenti immédiat** optionnel sous drapeau jaune ; **résumé de course** de 30 à 60 s à la fin, avec caméras télé (`js/09b-replay.js`) ; mode photo existant relié.
**Réussite** : sur 10 courses du banc, chaque accident et chaque changement de leader figurent dans le résumé ; mémoire du replay bornée (mesurée).

### R11 · Garage et personnalisation (L)
- **Garage 3D** (le même décor que l'accueil) : livrée (éditeur existant `js/05d-livery.js`), couleurs, numéro et police, jantes, casque, combinaison, gants.
- **Collection** : éléments cosmétiques **débloqués par la carrière** (victoires, titres, défis), jamais par de l'argent réel.
- **Codes de livrée** à copier-coller pour partager sans serveur.
- Les règles de la série s'appliquent en course (numéro lisible, couleurs de l'équipe si contrat).
**Réussite** : un code de livrée recopié redonne exactement la même voiture ; aucun cosmétique ne change les performances.

### R12 · Graphismes plus réalistes (XL)
- **Silhouettes de voitures** par discipline, plus proches du réel sans copier de voiture existante : monoplace de Grand Prix (halo, pontons, ailerons à plusieurs éléments, fond plat), stock-car moderne, camion, monoplace d'ovale, GT, prototype, Hypercar, kart, etc. Géométrie lissée (au-delà des boîtes), toujours générée par le code (GeoBuilder), avec niveaux de détail.
- **Matériaux** : peinture brillante avec reflets, carbone, caoutchouc, métal ; pneus avec flanc et marquage inventé.
- **Stands, tribunes, foule** plus crédibles (variété, mouvement), décors par lieu.
- Textures : procédurales comme aujourd'hui ; des textures CC0 (Poly Haven, ambientCG) peuvent servir de **référence** ou être **réduites et intégrées** au dépôt si le poids reste petit (≤ 1 Mo au total), pour respecter le hors-ligne et la CSP.
- Budgets par niveau mesurés (appels de dessin, triangles, temps CPU) avant/après.
**Réussite** : captures avant/après sur 6 disciplines × 3 niveaux ; « Moyen » reste ≤ 150 appels de dessin et le temps CPU par image ne monte pas de plus de 10 %.

### R13 · Adversaires plus humains (XL)
- **Styles de pilotes** : agressif, défensif, régulier, irrégulier, spécialiste pluie, etc., visibles dans leur conduite.
- **Erreurs crédibles** : blocage de roue, freinage trop tard, sortie large sous pression, faute en fin de relais quand les pneus sont usés, plus fréquentes sous pression d'un poursuivant.
- **Attaque et défense visibles** : changement de ligne pour défendre, plongeon au freinage, aspiration, croisement à la sortie ; respect des règles (un seul changement de direction en Grand Prix).
- **Stratégies variées** : undercut et overcut, arrêts sous neutralisation, gestion de l'énergie.
- **Suivi de la ligne** : rapprocher l'IA du tour théorique.
**Réussite** (`ai-bench.js`) : au niveau 100, écart au tour optimal ≤ 6 % sur toutes les courses du banc (aujourd'hui de 6 % à 22 % ; `gp:riviera` 22 %) ; hors-piste ≤ 0,5 s par tour ; corrélation talent/classement entre 0,5 et 0,85 partout (aujourd'hui de 0,26 à 0,94) ; reproductibilité intacte.

### R14 · Fidélité des 22 disciplines (XL, découpable en sous-lots)
Pour chaque discipline, une fiche de vérification : règlement (départ, drapeaux, pénalités, arrêts), format du week-end (R4), voiture (silhouette R12, performances `REAL`), affichage par défaut, avant-course, célébration, radio.
- Corriger les dimensions hors tolérance mesurées par `real-bench.js` (`retro`, `derby`, `mower`) et resserrer la tolérance des performances à **5 %**.
- Revérifier chaque fiche `REAL` sur des sources publiques ; données externes possibles pour les monoplaces (FastF1/OpenF1) et les tracés (TUMFTM racetrack-database), voir `docs/OUTILS.md`.
**Réussite** : `real-bench.js` sans écart > 5 % ; un week-end complet par discipline dans le banc ; fiche de vérification remplie pour les 22.

### R15 · Performance et robustesse (M)
- Gestion propre de la perte de contexte WebGL (texture générée sur le GPU et cibles de rendu recréées) ; mesure du temps GPU en développement (stats-gl ou requêtes de minutage quand l'extension existe).
- Budgets par niveau revus après R12 ; anisotropie selon le niveau (aujourd'hui fixée à 4) ; mémoire bornée pour le replay et les ralentis.
**Réussite** : perte de contexte simulée sans image fausse ; niveaux graphiques dans leurs budgets.

### R16 · Audit final (L)
Tous les bancs, parcours complet des menus au clavier, à la manette et au tactile, captures de chaque discipline, relecture des deux langues, mise à jour du README et de `docs/ANALYSE_CODE.md`.

---

## 6. Ce qui est retiré ou fusionné

| Élément actuel | Devient |
|---|---|
| Porte **Histoire** de l'accueil | Événements de la carrière (R6) |
| Carrière **propriétaire**, **mode manager**, **fonder ton écurie**, achat de voitures | Retirés ; sauvegardes converties (R5) |
| Colonne « 7 premiers + rival + toi » | Colonne complète + fenêtre relative (R1) |
| Qualifs et week-ends répartis entre plusieurs surcouches | Un moteur de week-end unique (R4) |
| Spotter d'ovale seul | Spotter et ingénieur pour toutes les séries (R3) |
| Podium unique | Célébrations par famille de séries (R9) |
| Menus actuels | Menus façon F1 25 (R7) |

## Sources des recherches
- [EA — F1 25, fonctionnalités](https://ea.com/games/f1/f1-25/features), [F1 25 Career deep dive](https://www.ea.com/games/f1/f1-25/news/f1-25-career-deep-dive), [ESPN — My Team](https://africa.espn.com/gaming/story/_/id/44615528/ea-sports-f1-25-preview-my-team), [TechRadar](https://techradar.com/gaming/f1-25-review), [PC Gamer](https://www.pcgamer.com/games/racing/f1-25-review/), [EA — conseils F1 25](https://www.ea.com/sports/news/f1-25-tips-and-tricks), [EA — saison 2026](https://www.ea.com/sports/news/f1-25-2026-season-edition-tips-and-tricks), [EA — advancements deep dive](https://www.ea.com/games/f1/f1-25/news/f1-25-advancements-deep-dive)
- [Operation Sports — NASCAR 25](https://www.operationsports.com/nascar-25-review-a-pleasant-surprise), [TheSixthAxis](https://www.thesixthaxis.com/2025/10/22/nascar-25-review/), [Top Gear](https://www.topgear.com/car-news/gaming/nascar-25-review-iracing-consoles), [OpenCritic](https://opencritic.com/game/19254/nascar-25/reviews), [NASCAR Heat 5 (Wikipedia)](https://wikipedia.com/wiki/NASCAR_Heat_5), [Operation Sports — Heat 5](https://operationsports.com/nascar-heat-5-review-familiar-but-in-a-good-way)
- [iRacing — spotter et messages](https://support.iracing.com/support/solutions/articles/31000170136-competition-spotter-and-crew-chief-messages), [iRacing — spotting](https://support.iracing.com/support/solutions/articles/31000162971-spotting)
- [Motorsport Magazine — graphismes télé F1](https://www.motorsportmagazine.com/articles/single-seaters/f1/formula-1s-tv-graphic-balancing-act), [Forum EA — graphismes de retransmission](https://forums.ea.com/discussions/f1-games-franchise-discussion-en/f1-broadcast-graphics/8410893), [Autosport forum — colonne de classement](https://forums.autosport.com/topic/225206-death-by-a-thousand-cuts-is-f1s-timing-tower-too-much-of-a-good-thing)
- [Game Rant — jeux de course Roblox](https://gamerant.com/best-racing-games-on-roblox/), [Bloxodes — personnalisation Driving Empire](https://bloxodes.com/wiki/driving-empire/customization-upgrades), [Roblox — récompenses d'engagement](https://create.roblox.com/docs/resources/feature-packages/engagement-rewards), [Roblox — rétention](https://create.roblox.com/docs/en-us/production/analytics/retention)
