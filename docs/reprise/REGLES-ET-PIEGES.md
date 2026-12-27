# Règles et pièges à connaître avant de coder

Notes de travail réunies le 27 décembre 2026. Lire d'abord les trois premières parties, puis seulement le sujet touché : `docs/` contient le détail. Une note peut avoir vieilli : vérifier dans le code.

## 1. Règles du projet

- OVALIA est un jeu de course Three.js dans le navigateur, **sans étape de build**. On garde ce moteur.
- Répondre en français simple et court. Mettre le détail dans `docs/`.
- Les listes données sont des exemples : chercher aussi les autres défauts du même genre. Priorité au confort et au plaisir de jeu.
- Petits lots, un ou deux sujets à la fois. Plusieurs sujets indépendants peuvent avancer en parallèle.
- Claude prend seul les décisions de conception et enchaîne les lots, sans demander de validation. Ce qui ne plaît pas est changé ensuite.
- Pendant le travail, lancer seulement les tests des fichiers modifiés. Les tests longs, seulement sur demande.
- Ouvrir la pull request dès que le lot est prêt. Ne pas attendre les tests GitHub, trop longs : se remettre à jour sur main, tester soi-même dans le jeu (bancs touchés, images), puis fusionner.
- Noms inventés seulement : ni vraies marques, ni vrais circuits.
- Modifier les fonctions directement, sans surcouche.
- Avant chaque envoi : `node tools/harness/statique.js`, puis `node tools/sw-version.js` si le jeu a changé, et `graphify update .` si l'outil est là (voir `CLAUDE.md`).
- Le jeu est joué surtout sur ordinateur, au niveau graphique **Hyper Max (7)** : juger les images à ce niveau. Il doit être beau **et** fluide.
- Pas de vue du ciel pour conduire. Les essais libres et les permis ont été refusés.

## 2. Méthode : « fait » veut dire « vu dans le jeu »

- Regarder l'écran comme un joueur exigeant, pas relire le code. Images avant et après, et aussi les écrans intermédiaires.
- Regarder tout ce que l'image montre, pas seulement le défaut nommé.
- Tout ce qui touche le joueur s'essaie avec une conduite de joueur (pédales à fond, voiture neuve), jamais seulement avec l'IA. Modèle : `tools/harness/tenir.js`.
- Un résultat identique dans les 25 sports, ou trop beau, est suspect.
- Lire chaque phrase affichée à côté de l'état réel : la course fait-elle exactement ce qui est écrit ?
- Pour ce qui reste après une action : courir deux fois la même course, avec et sans l'action, et comparer tout l'état.
- Au téléphone, essayer le glissement et les cinq directions. Dire franchement ce qui n'a pas été essayé (vrai téléphone, vrai volant, vraie manette).

## 3. Tests, fusion et mise en ligne

- Tester vite : `node tools/harness/tout.js --modifies`, ou `--bancs=a,b --par=3`. `--help` n'existe pas : il lance tout. Détail : `docs/TESTS-RAPIDES.md`.
- Un banc = une ligne dans la liste G de `tout.js`, avec sa durée `d` et son mode `r` (2 : ni dessin ni décor ; 1 : sans dessin ; absent : jeu complet, lent).
- Nouveau fichier du jeu : l'ajouter à `index.html` et à `FILES` dans `sw.js`. `16-main.js` reste après les modules du jeu ; attention à l'ordre des derniers scripts.
- Conflit sur `sw.js` ou `tout.js` : prendre la version de main et y remettre ses lignes. Une fusion mal résolue a déjà fait disparaître une fonction entière du jeu : relancer `statique.js` après chaque fusion.
- **Fusionné ne veut pas dire en ligne** : attendre que « pages build and deployment » soit vert avant la fusion suivante, car chaque fusion annule la publication en attente. Le site ne s'ouvre pas depuis les sessions : lire l'état du déploiement.
- Sur une pull request, « Tout passe » marqué « skipped » n'est pas vert : regarder l'exécution « push » de la branche.
- Une fusion sur main annule le passage complet des tests en cours.
- Du code écrit après `//` sur la même ligne ne s'exécute jamais. Trouvé six fois ; `statique.js` (étape F) le signale. Il ne voit pas une variable jamais déclarée : ouvrir chaque écran touché, en anglais aussi.
- La page interdit les scripts écrits dans le HTML (CSP).
- Un banc qui remplace une fonction du jeu (`Game.update`, `toast`, `setPause`, `requestAnimationFrame`…) déclenche l'anti-triche.
- L'écran de chargement (`G._loadHold`) retient la course et retarde les boutons de deux images : attendre sa fin, ou `Game.loaded(fn)`.
- `L.sim` met le joueur en pilote automatique ; `auto: false` pour conduire. `opt.pitmode = 0` pour qu'un pilote d'essai s'arrête. Une course rapide en règles « simple » n'a pas de stands.
- `startRace` relit l'époque dans `Save.quick.last.era` : appeler seulement `Epoques.set` mesure la voiture d'aujourd'hui.
- Lancer seuls : `podium`, le banc du son, et tout banc qui échoue quand plusieurs tournent ensemble. Une page qui perd le focus met la course en pause.
- Images Hyper Max : `profile.opt.quality = 7` après un chargement en qualité 1. Neutraliser `renderer.render` pendant la simulation. Les niveaux du téléphone : `quality: 3, qv: 4`.
- Après un changement de conduite : aussi `regles-1`, `regles-2`, `direction`, `coach`, `pilote`, et `node tools/audit/tours-vrais.js --ecrire`.

## 4. Sauvegarde et réglages

- Tout nouveau champ de sauvegarde ou de carrière est déclaré dans `tools/harness/save-migration.js`. Une saison commencée garde son calendrier (`calC`, `calV`, `calS`, `calG`).
- Nouveau réglage : `OPT_MAX` et `optDefaults` (`12-save.js`), puis `SET_REGROUP` (`15h-menus.js`), sinon aucun écran ne le montre. Pas de nouveau bouton dans la pause.
- La course lit ses règles par `Save.raceOpt(G)`, jamais `Save.opt`.

## 5. Écran, menus et commandes

- Tout nouvel élément affiché en course va dans `FIXES`, `RESTE` ou `PASSE` (`15zzzk-place.js`) ; jamais de règle CSS « si A est affiché, descendre B ». Banc `superpositions`.
- Message en course : `Game.toast` si ça concerne le joueur et ne se lit pas ailleurs, sinon `Game.detail`. Un mail qui ne demande rien est « info ». Aucune nouvelle fenêtre automatique.
- Au doigt, un menu répond au lever ; ce qui doit répondre tout de suite va dans `TOUT_DE_SUITE` (`08b-doigt.js`). Partage et copie : écouter `click`.
- Ne jamais écrire une lettre de touche en dur : `Input.label`, `Input.keyLabel` ou `keyTxt`.
- L'arrêt au stand se demande dans le menu rapide (`15zzc-mfd.js`). ZQSD pour conduire, flèches pour ce menu.
- `Game.qCats` est celui de `15p-cats2.js`.

## 6. Voitures, personnages et décor

- **Personnages** : utiliser `Perso` et `Profils`, sans refaire de corps (`docs/PERSONNAGES.md`). Une fiche prend 30 à 80 ms à créer : pendant un fondu, jamais en course. Une foule reste en `Fig`.
- Un objet posé d'après une voiture se met à jour dans `Game.followView`, sinon il reste figé en flashback, ralenti et replay. Un module qui garde un état caché donne `fbState` / `fbSet` et entre dans `MODS` (`15zzl-flashback.js`).
- Autocollant de voiture : `decalSkin`. Marques : la seule liste `MARQUES` (`04a-marques.js`), ajout à la fin seulement ; jamais de marque dans une carrosserie.
- Pièce près d'une roue : ajouter le décalage `sy` ; garder un os par roue ; jeu de 0,04 m au moins dans le passage de roue.
- Après un changement de forme : recaler `LAMPS`, `BRAKE_POS`, `lamp`, `brake`, vérifier cockpit et capot, lancer `fiches`, `carrosserie` et `chevauchements` avec `--only=`.
- Un modèle ne change ni les performances ni la taille de choc. On reconnaît chaque sport de derrière. Casque : `helmTone`.
- Budget de triangles très serré avec 30 voitures : 600 000 en Haut, 1 200 000 en Hyper. Mesures faites sans carte graphique.
- Arbres : `Tribunes.treeOk` (et `Arbres.add` sur la branche du lot 12). Bottes de paille : `Paille`. Rien au-dessus de la piste à moins de 4 m.
- Distances du public et des murs : `02b-lieux.js` seulement. Gravier : `Track.gravelAt`. Circuit routier nouveau : lui donner des `rails`.
- `bumps` est réservé à la terre. Un rayon vertical doit toucher la route avant l'herbe : bancs `route-1` et `route-2`.
- Nouveau circuit : `addTracks` après la création de la catégorie, vérifier que l'image tient la promesse du nom (`tools/audit/decor.js`), puis `planchers.js` et les lignes SQL. Nouvelle catégorie : `docs/CATEGORIES.md`, à la fin de `DISCIPLINES`.

## 7. Course, règles et sons

- Une fiche par sport : `Sport.of(G)` (`05z-sports.js`). Jamais de nom de discipline écrit dans une règle.
- Époques : lire `rules`, pas l'identifiant ; effacer tout réglage de conduite ajouté dans `applyDiscipline`.
- Savoir si une voiture est conduite par une personne : `Game.human(c)`, jamais `c === G.player`.
- Pluie : `Weather.lineWet()` pour la gomme et le DRS, `wetAt(car)` sous une voiture. Deux gommes obligatoires : `Tyres.two(G)`.
- `car.out` = abandon ; `car.hs` = cassée après l'arrivée, elle garde sa place. Bilan de course après la boucle de `Game.progress`.
- IA : garder une agressivité moyenne vers 0,6 ; comparer trois graines au moins, en Arcade et en Réaliste.
- Tout ce qui influe sur les drapeaux utilise le hasard à graine et repart de zéro à chaque course.
- `BCam.tv` de `09b-replay.js` est remplacé par celui de `15zk-finitions.js`.
- Nouvelle phrase de radio ou de commentateur : `node tools/voix/liste.js` ; les voix sont fabriquées par la tâche GitHub `voix.yml`. Ne rien pousser sur la branche pendant qu'elle tourne.

## 8. Carrière

- Une seule liste de pièces (`c.rd.proj`) et une seule monnaie pour la voiture. Repère : 20 à 25 pièces par saison de 12 courses (`intersaison.js`, `patron.js`).
- Nouvelle dépense : `FIN_IN` / `FIN_OUT` (`13k`) et `LINES` (`15zzzi-argent.js`). Prime affichée : `Argent.next`.
- Le joueur est toujours la voiture 0. Toute donnée liée à un pilote passe aussi par `Patron.swap`.
- Toujours passer la carrière à `nextCat`, `ladderOf` et `tierOf`. Dans un essai, `Temps.toRace(c)` avant la page du jour de course.

## 9. En ligne

- Un message réseau changé : augmenter `NET_VER`. Toute valeur qui compte est remise dans `startRace`.
- Chaque voiture appartient à son pilote ; l'hôte seul classe. Rien ne doit arrêter la simulation chez l'hôte.
- L'anti-triche doit admettre un retard rattrapé, sinon un joueur honnête sur appareil lent est exclu. Une valeur qui change en course ne doit pas être dans une table qu'il compare.
- Un nouveau choix de salon va dans « Modifier la course » (`15zzx-menus.js`), pas dans l'ancien `roomView`.
- Base en ligne : `supabase/EN-LIGNE.md`. Elle sert aussi à un autre projet : demander l'accord avant tout changement.
- Lien « bats mon temps » : changer `STEP` ou `Q` oblige à changer `VER`.
