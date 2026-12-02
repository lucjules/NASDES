# OVALIA — course sur ovale en 3D (ex-NASDES)

Jeu de course sur ovale (style NASCAR), jouable au clavier, à la manette, au volant, au tactile — sur **téléphone et PC**. **Aucun build, aucun serveur, aucune dépendance en ligne** : Three.js r128 est inclus (`vendor/`), les sons et la musique sont générés par WebAudio, les formes et textures par le code. Installable comme application (**PWA**) et jouable **hors ligne**. Interface en **français et anglais**.

> Le nom « OVALIA » doit être vérifié (disponibilité / marque) avant publication — voir [`docs/PUBLIER.md`](docs/PUBLIER.md).

## Lancer
- **En local** : ouvre `index.html` dans un navigateur récent (ça marche aussi depuis le disque, sans serveur).
- **En ligne gratuitement** : voir [`docs/PUBLIER.md`](docs/PUBLIER.md) (GitHub Pages, Netlify, itch.io…). Servi en HTTPS, le jeu s'installe sur l'écran d'accueil et fonctionne hors ligne.

## Commandes
| | Clavier (remappable) | Manette / volant | Tactile |
|---|---|---|---|
| Gaz · frein / marche arrière | `↑` `Z` `W` · `↓` `S` `Espace` | RT / A · LT / B | pédales GAZ · FREIN |
| Direction | `←` `→` · `Q` `D` · `A` `D` | stick gauche / volant | volant virtuel, flèches, ou **inclinaison du téléphone** (expérimental) |
| Stands | `E` | Y | bouton STANDS |
| Caméra · rétroviseur | `C` · `M` | RB · Retour | — |
| Replacer · pause | `R` · `P` `Échap` | LB · Start | — |

Toutes les touches se remappent dans **RÉGLAGES → CALIBRAGE** ; sensibilité, zone morte, retour au centre, taille et visibilité des commandes, gaucher, taille de l'affichage y sont réglables avec un test en direct. Volants de jeu : l'axe de direction et les pédales se calibrent d'un geste.

## Le jeu
- **Deux modes de conduite** : **Arcade** (réglages doux, ni carburant ni température de pneus) et **Simulation** (carburant et masse, gommes tendre/medium/dure, température et pression, aéro, vent, pluie).
- **4 circuits** : short track, ovale moyen, superspeedway, **roval** (avec virages à droite). Stands, limiteur et plan d'arrêt propres à chaque tracé.
- **Réglages de la voiture** (aérodynamique, pression et carrossage, suspension et équilibre, freins et rapports) avec préréglages ; **plan de stands** : carburant, gommes, réglages modifiables pendant l'arrêt.
- **Météo** : pluie variable avec piste mouillée / aquaplanage, vent, température de piste, vraie **nuit** (projecteurs, phares).
- **Carrière longue** (des dizaines de saisons) : divisions avec montée/descente, **histoire** en chapitres, **pilotes à personnalité** qui vieillissent, prennent leur retraite, rancunes durables, **recrues**, **écuries** et contrats (offres, salaire, satisfaction), **développement** (R&D, ingénieurs, mécaniciens), **palmarès** et records, 10 **trophées**, **classes de voitures** et peintures à débloquer, journal.
- **Modes spéciaux** (hors carrière) : contre-la-montre, épreuve de départ, endurance (simulation, 3× plus long), grille inversée — avec médailles bronze/argent/or par circuit.
- **Caméras** : poursuite, poursuite haute, capot, **cockpit**, **TV** (plans fixes au bord de la piste), **hélicoptère** ; **rétroviseur** (Auto / Oui / Non).
- **Replay** de fin de course : vitesse 0,25×–4×, barre de position, réalisateur automatique, voiture suivie au choix ; **mode photo** (orbite, zoom, capture PNG).
- **Son** : moteur, vent, pluie, foule, doublures, chocs, clé à choc aux stands, **radio d'équipe** (observateur, carburant, pneus, météo, drapeaux…), **commentateurs** et **musique des menus** (générée) ; voix de synthèse si le navigateur en propose (sinon : texte seul).
- **Graphismes** : voitures plus détaillées (roues rondes, jupes, échappements, feux stop), décor (arbres, grillage, tribunes couvertes, panneaux, bandes de gomme, nuages), fumée de pneus et gerbes d'eau ; résolution auto-adaptative pour tenir ~60 fps sur téléphone.
- **Sauvegardes** : 3 emplacements, export / import (texte), tolérance aux données corrompues et au stockage bloqué.

## Paramètres d'URL (utiles pour tester)
`?menu=0` démarrer la course directement · `?track=short|inter|super|roval` · `?seed=7` course reproductible · `?debug=1` (ou `F3`) fps · `?fixedres=1` désactive la résolution adaptative · `?touch=1` force l'interface tactile.

## Organisation du code
Scripts classiques (pas de modules, pas de build) chargés dans l'ordre de `index.html` ; ils partagent la portée globale. `sw.js` liste les fichiers mis en cache : **toute nouvelle fichier `js/…` doit y être ajouté**.

| Fichier | Rôle |
|---|---|
| `js/00-i18n.js`, `00b-lang-en.js` | traduction : `T('texte français', {params})`, dictionnaire anglais |
| `js/01-config.js` | tout l'équilibrage (`CFG`) : physique, économie, IA, carrière, nom du jeu |
| `js/02-utils.js` | utilitaires, `GeoBuilder` |
| `js/03-track.js` | circuits (segments analytiques, projection monde ↔ piste) |
| `js/04-world.js`, `04c-scenery.js` | décor fusionné ; décor détaillé (arbres, grillage, toits, panneaux, nuages) |
| `js/04b-phys.js` | modes Arcade/Simulation, gommes, carburant, météo, réglages |
| `js/05-car.js`, `06-fx.js`, `06b-night.js`, `07-pit.js` | voiture et dégâts, effets, nuit et pluie, stands |
| `js/08-input.js`, `09-camera.js`, `09b-replay.js` | commandes, caméras, rétroviseur, replay, mode photo |
| `js/10-ai.js`, `11-assist.js` | adversaires, aides à la conduite |
| `js/12-save.js`, `13-career.js`, `13b-meta.js` | sauvegardes à emplacements, carrière (logique pure), pilotes/écuries/histoire/trophées |
| `js/14-sound.js`, `14b-audio2.js` | son moteur et mini-carte ; effets, musique, radio, commentateurs, voix |
| `js/15-game.js`, `15b-meta-ui.js`, `16-main.js`, `17-pwa.js` | jeu (course, HUD, menus), écrans de carrière, démarrage, installation PWA |

`window.NASDES` expose les modules à la console (`NASDES.CFG`, `NASDES.Game`, `NASDES.Replay`…).

## Analyse joueur
Voir [`docs/ANALYSE_JOUEUR.md`](docs/ANALYSE_JOUEUR.md) : public visé, sensation de conduite mesurée avec des pilotes simulés, rééquilibrage, aides, carrière.

## État de la vérification
Testé en navigateur sans affichage (Chromium + Playwright, rendu logiciel) : circuits (fermeture, projection, équivalence avec l'ancien ovale), courses complètes sur les 4 circuits (IA), simulation (carburant, pneus, pluie, arrêts), réglages et plan de stands, carrière sur 8 saisons simulées (vieillissement, retraites, offres, histoire, trophées), modes spéciaux, replay, caméras, rétroviseur, mode photo, radio et commentateurs (voix simulée), rendu audio hors ligne de la musique et des effets (niveaux, absence de saturation), hors ligne (service worker), couverture de l'anglais, menus et mises en page téléphone.

**Non vérifié** (à tester sur de vrais appareils) : la sensation de conduite à la main, les fps réels sur téléphone, l'inclinaison (gyroscope), manettes et volants réels, iOS / Safari, la qualité des voix de synthèse (variable selon le navigateur) et le rendu sonore « à l'oreille », l'équilibrage avec de vrais joueurs (mesuré seulement avec un pilote IA).
