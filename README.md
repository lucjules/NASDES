# NASDES — course sur ovale en 3D

Prototype jouable d'un jeu de course sur ovale (style NASCAR) : **un seul fichier `index.html`**, Three.js r128 chargé depuis cdnjs (version fixée), aucun build, aucun serveur, aucun asset externe (formes simples, sons générés par WebAudio).

## Lancer
Ouvre `index.html` dans un navigateur récent (connexion Internet nécessaire pour charger Three.js). Fonctionne au clavier **et** au tactile (détection automatique).

| Clavier | |
|---|---|
| Gaz / frein (marche arrière) | `↑` `Z` `W` / `↓` `S` `Espace` |
| Direction | `←` `→` · `Q` `D` · `A` `D` |
| Stands (arrêt automatique) | `E` |
| Caméra · replacer la voiture | `C` · `R` |
| Pause / réglages · recommencer | `P` `Échap` · `Entrée` |

Tactile : volant virtuel **ou deux flèches** (au choix), **GAZ** et **FREIN**, **STANDS** au-dessus du frein ; disposition gaucher, taille et visibilité réglables (RÉGLAGES → CALIBRAGE).

## Le jeu
- **Course** de 8, 10 ou 15 tours (≈ 5, 7 ou 10 min) contre 21 adversaires IA : ils suivent une ligne, doublent, bloquent, profitent du sillage, réagissent aux épaves, font de rares erreurs.
- **Collisions** réalistes (masses, rebonds, rotation), **dégâts** par zone (vitesse, adhérence, direction qui dérive), carrosserie déformée, fumée, débris, **drapeau jaune**, abandon à 100 %.
- **Stands** : réparation et pneus neufs contre de l'argent (pilote automatique de l'entrée à la sortie).
- **Économie** : gain selon la position, prime par dépassement, **3 contrats de sponsors** par course.
- **Garage** : moteur, pneus (usure pendant la course), carrosserie, équipe des stands ; 5 niveaux, prix croissants ; progression **sauvegardée** (`localStorage`, tolérante aux erreurs).
- **Mode CARRIÈRE** : saisons de 6 manches (circuits aux conditions différentes : jour, crépuscule, piste chaude, couvert, nuit), classement aux points, 4 divisions avec montée / descente, contrat de saison, rival, adaptation automatique du niveau. Départ selon le classement. Progression propre à la carrière (argent, garage, équipe des stands).
- **Aides à la conduite** (aucune / légère / forte), **conseils** « LÂCHE / FREINE » avant un virage, gaz automatique, début de course protégé.
- **Calibrage des commandes** avec test en direct : sensibilité, zone morte, retour au centre et finesse du clavier, volant ou flèches, gaucher, taille et visibilité des commandes, taille de l'affichage.
- **Course rapide** : une course isolée avec ses propres réglages (difficulté, tours).
- **Réglages** : difficulté, nombre de tours, réalisme des dégâts, unités, qualité (auto-adaptative), son, vibrations, mini-carte.

## Paramètres d'URL (utiles pour tester)
`?menu=0` démarrer la course directement · `?seed=7` course reproductible · `?debug=1` (ou `F3`) affiche les fps · `?fixedres=1` désactive l'adaptation de résolution · `?touch=1` force l'interface tactile.

## Équilibrage
Tout l'équilibrage est dans l'objet `CFG` en haut du script : circuit, physique, voiture de base, économie et prix (`eco`), usure des pneus (`tire`), dégâts (`damage`), stands (`pit`), IA (`ai`) et niveaux de difficulté (`diff`) et mode carrière (`career` : divisions, circuits, points, contrats). `window.NASDES` expose le jeu à la console (`NASDES.CFG`, `NASDES.Game`...).

## Architecture du fichier
Configuration → outils → circuit (géométrie analytique, projection monde ↔ piste) → décor → voiture et physique arcade (rectangles orientés, impulsions) → effets → stands → contrôles (clavier + tactile) → caméra → IA → aides à la conduite → sauvegarde, contrats, carrière (logique pure) → son et mini-carte → réglages → jeu (course, économie, garage, HUD).

## Analyse joueur
Voir [`docs/ANALYSE_JOUEUR.md`](docs/ANALYSE_JOUEUR.md) : public visé, sensation de conduite mesurée avec des pilotes simulés, rééquilibrage, aides, carrière.

## État de la vérification
Testé en navigateur sans affichage (Chromium + Playwright, rendu logiciel) : logique du circuit, physique, collisions, IA (courses complètes), stands, économie, sauvegarde (y compris données corrompues et stockage bloqué), menus, calibrage tactile, carrière (saison complète, rechargement pendant le bilan) et mises en page téléphone (portrait et paysage).
**Non vérifié** : la sensation de conduite à la main, les fps réels sur téléphone, l'équilibrage avec de vrais joueurs (mesuré seulement avec un pilote IA), le rendu sonore à l'oreille (seuls les paramètres audio ont été contrôlés).
