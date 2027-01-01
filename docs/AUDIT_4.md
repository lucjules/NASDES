# Quatrième audit : tout le jeu, de la grille de départ à la sauvegarde

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


Tu m'as demandé un **audit complet** d'OVALIA. Les trois audits précédents avaient déjà corrigé beaucoup de choses. J'ai donc cherché ce qui restait cassé, en faisant tourner le vrai jeu dans un navigateur sans affichage, accéléré et piloté par l'IA du jeu.

Voici ce que j'ai fait :

- **196 courses complètes** : chaque catégorie sur chacun de ses circuits (3 830 voitures au départ).
- **6 carrières simulées** de bout en bout (277 courses) : stock-car avec un bon et un mauvais pilote, Grand Prix, karting, derby, drift.
- **Les situations de course avec le joueur** : voiture arrêtée en piste, arrêt aux stands demandé, drapeaux, voiture de sécurité, sur ovale, circuit routier et kartodrome.
- **5 parcours de l'interface au hasard** : français et anglais, PC et téléphone, 1 900 actions et 1 171 boutons touchés.
- **La mémoire** sur 18 courses enchaînées, et le coût d'affichage des 6 niveaux graphiques.
- **L'éditeur de circuits** : 30 circuits tirés au hasard, codes de partage abîmés.
- **Les sauvegardes** : 600 sauvegardes abîmées, 5 sauvegardes cassées au démarrage.
- **Le mode hors ligne** et **le code** (syntaxe, ESLint, listes de fichiers).

---

## 1. Ce que j'ai corrigé

### 1.1 Carrière : des fans et de l'argent sans fin

**Le problème.** Les fans augmentaient d'un pourcentage sans limite : +6 % par podium, +12 % par victoire. Les produits dérivés rapportent 2 % des fans à chaque course. Un bon pilote multipliait donc ses fans par 2,5 chaque saison, et l'argent suivait :

- carrière stock-car d'un bon pilote : **6,57 millions d'euros après 8 saisons** ;
- en prolongeant le calcul : 90 millions de fans après 10 saisons.

À ce rythme, l'argent n'a plus de valeur dans la carrière.

**La correction** (`js/13c-career2.js`). La hausse ralentit quand les fans approchent de 250 000. Elle s'arrête à 250 000.

- Une carrière qui commence ne voit presque pas la différence. À 10 000 fans, on garde 96 % de la hausse.
- Les pertes de fans (mauvais résultats) ne changent pas.
- Les produits dérivés sont calculés sur 250 000 fans au plus, soit 5 000 € par course au maximum. C'est aussi vrai pour une carrière déjà au-delà du plafond.

**Après** : la même carrière (bon pilote, stock-car, 8 saisons) finit avec **1,67 million d'euros au lieu de 6,57**.

| Saison | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Fans en fin de saison | 12 238 | 48 692 | 106 126 | 182 905 | 224 048 | 241 195 | 246 951 | 248 961 |
| Produits dérivés de la saison | 1 310 € | 7 470 € | 18 540 € | 36 130 € | 49 750 € | 56 210 € | 58 650 € | 59 570 € |

Les fans se stabilisent sous 250 000, et les produits dérivés vers 60 000 € par saison. L'argent monte encore d'environ 250 000 € par saison, surtout grâce aux primes de course, mais il ne s'emballe plus.

### 1.2 Une fuite de mémoire graphique à chaque course

**Le problème.** Les voitures proches de la caméra reçoivent un « squelette » pour faire tourner les roues. Chaque squelette garde une petite texture sur la carte graphique. Quand la voiture est reconstruite pour la course suivante, le squelette était jeté sans libérer sa texture.

- 14 à 16 textures de plus à chaque course ;
- de 30 à 280 textures après 18 courses enchaînées, sans jamais redescendre.

Chaque texture est petite (1 Ko), mais la fuite n'a pas de fin pendant une longue session.

**La correction** (`js/15zb-vehicules.js`). Le squelette est libéré quand on le retire.

**Après** : de 26 à 31 textures selon le circuit, et le même nombre à chaque retour sur un circuit (8 courses enchaînées sur 3 circuits).

### 1.3 Le rétroviseur dessiné dans un cadre caché

**Le problème.** En pause, en mode photo ou sur le podium, le cadre du rétroviseur est masqué. Le jeu dessinait quand même le rétroviseur, avec une taille négative :

- 152 avertissements de la carte graphique sur téléphone, en 400 actions ;
- une image inutile calculée à chaque instant pendant la pause.

**La correction** (`js/15-game.js`). Rien n'est dessiné si le cadre fait moins de 12 pixels.

**Après** : 0 avertissement sur un nouveau parcours de 450 actions sur téléphone.

### 1.4 Le message des stands automatiques

Avec les **arrêts aux stands automatiques**, demander un arrêt affichait « Stand demandé : entrée en fin de virage 4 ». C'est juste sur un ovale, mais faux sur un circuit routier, un kartodrome ou un circuit de ville.

Le message dit maintenant : « Stand demandé : le pilote auto entre au prochain passage devant les stands ». Il est traduit en anglais.

### 1.5 Du français en mode anglais

- Les titres de course rapide **« À DEUX »** et **« CONTRE-LA-MONTRE »** restaient en français. Ils manquaient au dictionnaire. Ils deviennent « TWO PLAYERS » et « TIME TRIAL ».
- Dans les réglages, l'option **« Visibilité des commandes : Pleine »** s'affichait « Solid disc » en anglais. Le même mot français servait aussi pour un modèle de jante, et le dictionnaire ne garde qu'une traduction par mot. La jante s'appelle maintenant « Disque plein ». Les jantes sont enregistrées par numéro : les livrées déjà sauvées ne changent pas.
- Dans l'éditeur de disposition de l'écran, l'exemple de classement affichait **« TÊTE »** en anglais. Il affiche maintenant « LEADER », comme le vrai classement.

**Après** : un nouveau parcours de 450 actions en anglais sur téléphone ne trouve plus aucun texte français.

---

## 2. Ce que j'ai vérifié et qui marche

| Domaine | Ce que j'ai testé | Résultat |
|---|---|---|
| Courses | 196 courses, toutes les catégories sur tous leurs circuits | **0 erreur du jeu**, 0 position ou vitesse impossible |
| Drapeaux | Voiture du joueur arrêtée en piste, règles complètes | Ovale : voiture de sécurité. Circuit routier : drapeau jaune local, puis voiture de sécurité virtuelle, puis voiture de sécurité. Karting : drapeau jaune local seulement |
| IA sous drapeau | Vitesse des IA sous voiture de sécurité, voiture de sécurité virtuelle et zone jaune | Elles ralentissent toutes |
| Stands | Arrêt demandé sur ovale et sur circuit routier | Arrêt fait, course terminée |
| Fréquence d'image | Même course à 20 et à 60 images par seconde | Moins de 0,2 % d'écart |
| Carrières | 6 carrières, 277 courses | **0 erreur**. Sauvegarde de 20 à 25 Ko. Mémoire graphique stable |
| Sauvegardes | Export puis import | Identique |
| | 600 sauvegardes abîmées au hasard (mauvais types, valeurs extrêmes, champs supprimés) | **0 plantage** : refusées ou réparées |
| | 5 sauvegardes cassées dans le navigateur (texte illisible, tableau, nombre, champs faux) | Le jeu démarre à chaque fois |
| Codes de circuit | 200 circuits encodés puis décodés | 200 identiques |
| | 2 000 codes abîmés et 500 textes au hasard | **0 plantage**. 4 codes abîmés restent lisibles et donnent un circuit valide |
| Éditeur | 30 circuits tirés au hasard (modèles, ancien format, dessins à main levée) | 18 acceptés. 12 refusés avec un message clair : tracé qui se croise, tracé en 8, ligne des stands trop courte. Sur les 18 acceptés : l'IA fait ses tours, aucune voiture bloquée, 0 erreur |
| Hors ligne | Installation, puis rechargement sans réseau | 93 fichiers en cache. Le jeu se recharge sans réseau |
| Interface | 5 parcours au hasard (FR/EN, PC/téléphone) | **0 erreur du jeu** |
| Code | 77 fichiers JavaScript | Syntaxe correcte. ESLint : aucune variable inconnue. Les listes de fichiers de `index.html`, de `sw.js` et du disque sont identiques |

---

## 3. Les 196 courses en chiffres

Course rapide, réglages par défaut, toutes les voitures pilotées par l'IA (celle du joueur aussi).

| Catégorie | Courses | Voitures arrivées | Détruites | Sorties de piste par course | Tonneaux | Tour médian / temps de référence | Durée (min) |
|---|---|---|---|---|---|---|---|
| Stock-car | 20 | 93 % | 8 | 7 | 8 | 0,90 à 1,01 | 4 à 8,7 |
| Grand Prix | 15 | 96 % | 9 | 17 | 5 | 0,91 à 1,05 | 5,5 à 7,1 |
| GT | 18 | 99 % | 3 | 20 | 3 | 0,90 à 1,02 | 5,5 à 6,5 |
| Hypercars | 17 | 91 % | 11 | 17 | 10 | 0,88 à 1,04 | 3,7 à 6,9 |
| Monoplaces ovales | 14 | 92 % | 1 | 11 | 6 | 0,85 à 1,04 | 4,7 à 7,8 |
| Endurance | 13 | 98 % | 6 | 14 | 5 | 0,89 à 1,01 | 6 à 8,1 |
| Camions | 12 | 91 % | 2 | 1 | 3 | 0,89 à 1,09 | 3,4 à 8,1 |
| Anciennes (années 70) | 10 | 99 % | 2 | 1 | 2 | 0,88 à 1,02 | 6,1 à 8,3 |
| Drift | 10 | 100 % | 0 | 2 | 0 | 0,91 à 0,99 | 4,9 à 5,7 |
| Camions monstres | 8 | 89 % | 7 | 6 | 0 | 0,90 à 1,05 | 5,8 à 6,7 |
| Formule électrique | 7 | 85 % | 0 | 13 | 3 | 0,90 à 0,99 | 3,4 à 6,4 |
| Karting | 7 | 100 % | 0 | 0 | 0 | 0,97 à 0,99 | 5,9 à 6,5 |
| Derby de démolition | 6 | 91 % | 12 | 15 | 0 | 0,94 à 1,94 | 1 à 3,1 |
| Late models | 6 | 79 % | 2 | 1 | 3 | 0,89 à 0,98 | 4,3 à 6,5 |
| Midgets | 6 | 100 % | 0 | 0 | 0 | 0,86 à 1,00 | 5,9 à 6,6 |
| Sprint cars | 6 | 100 % | 0 | 0 | 0 | 0,88 à 1,01 | 6,2 à 6,7 |
| Legends | 5 | 100 % | 0 | 0 | 0 | 0,85 à 0,95 | 5,9 à 6,4 |
| Modifieds (terre) | 4 | 100 % | 0 | 0 | 0 | 0,87 à 1,01 | 5,9 à 6,9 |
| Tondeuses à gazon | 4 | 98 % | 0 | 0 | 0 | 0,94 à 1,00 | 5,7 à 6 |
| Rallycross | 4 | 100 % | 0 | 14 | 0 | 0,90 à 0,99 | 5,5 à 6,1 |
| Super-modifieds | 4 | 100 % | 0 | 0 | 2 | 0,87 à 0,96 | 5,7 à 6,9 |

Ce qu'on retient :

- **Le temps de référence est juste.** Hors derby, le tour médian est entre 0,85 et 1,09 fois le temps de référence (0,95 en moyenne). Hors derby, les courses qui vont au bout durent de 5 à 9 minutes. Les durées plus courtes du tableau sont celles des 6 courses arrêtées (point suivant).
- **Les courses courtes ont une explication.** 6 courses se sont arrêtées sans arrivée, parce que la voiture du joueur a été détruite ou a abandonné. Dans mon banc de test, c'est l'IA qui la conduit. Dans le jeu, la course s'arrête alors et le classement s'affiche : c'est voulu.
- **Le derby** dure 3 minutes au plus, c'est sa règle. Ses temps au tour ne servent à rien.
- **Une course de Late models sur l'Ovale moyen ne s'est pas terminée** en 12 minutes : 19 voitures arrivées, 2 abandons, et la voiture du joueur toujours en course à la 20ᵉ place. Je l'ai rejouée deux fois : seule, puis après les 16 mêmes courses dans la même page. Les deux fois, elle se termine normalement (en 7 min 16 s, puis 7 min 20 s, avec 22 voitures arrivées). Les courses ont une part de hasard, je n'ai donc pas pu revoir ce blocage. C'est sans doute le cas déjà vu au 3ᵉ audit : la voiture du joueur, conduite par l'IA de mon banc de test, reste coincée et ne repart pas. Dans le vrai jeu, tu la replaces (touche R, ou REPLACER LA VOITURE sur téléphone).

---

## 4. Les carrières

| Carrière | Pilote | Saisons | Courses | Ce qui se passe | Argent à la fin |
|---|---|---|---|---|---|
| Stock-car | bon | 8 | 96 | Champion chaque saison, monte en division 3 après 2 saisons | 6,57 M€ avant la correction, 1,67 M€ après |
| Stock-car | mauvais | 6 | 72 | 20ᵉ ou 21ᵉ chaque saison, reste en division 1 | 63 880 € |
| Grand Prix | moyen | 3 | 45 | 11ᵉ ou 12ᵉ, reste en division 1 | 157 710 € |
| Karting | bon | 3 | 24 | Champion, monte deux fois | 98 432 € |
| Derby | moyen | 2 | 24 | 15ᵉ, reste en division 1 | 16 270 € |
| Drift | moyen | 2 | 16 | Champion deux fois, monte deux fois | 176 049 € |

Aucune erreur, aucune dette, et la sauvegarde reste petite (20 à 25 Ko). La mémoire graphique ne grossit pas d'une saison à l'autre.

---

## 5. Mémoire et performance

**18 courses enchaînées** dans la même page, de toutes les catégories :

| | Géométries | Textures | Mémoire JavaScript |
|---|---|---|---|
| Avant la correction | 96 à 160, stable | **30 → 280**, sans jamais redescendre | 49 à 120 Mo, sans tendance |
| Après la correction | stable | **26 à 28** | sans tendance |

**Niveaux graphiques** (Superspeedway, 30 voitures, rendu logiciel, donc beaucoup plus lent qu'une vraie carte graphique) :

| Niveau | Appels de dessin | Triangles | Taille de l'image |
|---|---|---|---|
| 1 | 127 | 77 000 | 768 × 432 |
| 2 | 130 | 106 000 | 1 024 × 576 |
| 3 | 131 | 177 000 | 1 280 × 720 |
| 4 | 131 | 256 000 | 1 280 × 720 |
| 5 et 6 | (post-traitement : non mesurable ainsi) | | 1 280 × 720 et 1 920 × 1 080 |

Le coût monte régulièrement d'un niveau à l'autre. Il n'y a ni saut ni erreur.

---

## 6. Ce que je n'ai pas changé (et pourquoi)

**Équilibre du jeu.** Ce sont des choix de conception. Je te les signale, mais c'est à toi de décider.

- **L'argent reste facile**, même sans la fuite des fans. Un mauvais pilote de stock-car, 20ᵉ chaque saison, a 63 880 € après 6 saisons. En drift, il n'y a que 2 voitures par épreuve : un pilote moyen gagne presque tout et a 176 000 € en 2 saisons.
- **La règle des deux gommes** (Grand Prix) s'applique aussi aux courses courtes. Dans une course de 5 minutes, il faut quand même s'arrêter pour changer de gomme.
- **Usure des pneus** : environ +10 % au temps au tour après 10 tours. C'est sensible, mais cohérent avec l'arrêt aux stands.
- **Superspeedways** : de 100 à 180 changements de leader par course, à cause de l'aspiration. C'est réaliste, mais c'est beaucoup.

**Petits défauts connus.**

- **Sorties de piste des IA** sur la Forêt des Brumes, Port-Azur et la Boucle Sauvage : de 40 à 80 par course pour tout le plateau. Déjà signalé au 3ᵉ audit. Pour les supprimer, il faudrait revoir la trajectoire de l'IA virage par virage.
- **Casse** sur les Rovals, et en camions monstres sur le Rallycross Park (6 camions détruits sur 12).
- **Une voiture en marche arrière** sur la piste ne déclenche aucun drapeau.
- **Temps estimé dans l'éditeur** : les voitures font souvent leur tour 6 à 14 % plus vite que l'estimation. En karting, sur un grand circuit dessiné, c'est l'inverse : le tour est environ 1,4 fois plus long que prévu. La durée d'une course sur un circuit perso est donc approximative.
- **Téléphone** :
  - les onglets « Championnat » et « Histoire » de la course rapide dépassent à droite de l'écran. On peut les faire défiler du doigt, mais rien ne l'indique ;
  - un sous-titre de course rapide (« Ovale moyen · Stock-car · 7 min ») est coupé de 4 pixels.
- **Dictionnaire anglais** : 8 mots français ont deux traductions selon l'endroit (Départ : Go ou Start ; Capot : Hood ou Bonnet ; REJOUER : RETRY ou RACE AGAIN ; Contre-la-montre : Time attack ou Time trial…). Le dictionnaire n'en garde qu'une, la dernière. L'anglais reste juste partout.
- **Sauvegarde illisible** : si la sauvegarde du navigateur est abîmée, le jeu démarre avec une partie vide. La sauvegarde abîmée est remplacée à la première écriture, sans copie de secours.

**Le code.** Il fonctionne, mais :

- Beaucoup de fichiers remplacent des fonctions définies par d'autres fichiers (ESLint en compte 32, sans les méthodes du jeu remplacées de la même façon). L'ordre de chargement est donc important.
- Il reste du code mort : une partie de l'ancien éditeur à pièces (`js/15x-editor.js`), qui ne sert plus depuis l'éditeur au dessin, et un bloc `if (0)` dans `js/15b-meta-ui.js`.
- ESLint trouve 62 variables inutilisées.
- Un commentaire de `js/12-save.js` parle encore d'« OVALIA 2 ».
- Le manifeste de l'application est en français seulement.

Toucher à cela demanderait une réorganisation, avec un vrai risque de casser ce qui marche, pour aucun gain visible par le joueur.

---

## Fichiers modifiés

| Fichier | Contenu |
|---|---|
| `js/13c-career2.js` | Plafond doux des fans et des produits dérivés |
| `js/15zb-vehicules.js` | Le squelette des roues libère sa texture |
| `js/15-game.js` | Rétroviseur non dessiné quand son cadre est caché. Message des stands automatiques |
| `js/00b-lang-en.js` | « À DEUX », « CONTRE-LA-MONTRE », « Disque plein », message des stands |
| `js/15q-custom.js` | Jante « Pleine » renommée « Disque plein » |
| `js/15u-ui3.js` | Exemple de classement de l'éditeur de disposition : « LEADER » |
| `sw.js` | Version `ovalia-v29`, pour que les joueurs reçoivent les corrections |
| `README.md` | Lien vers ce rapport |

---

## Comment j'ai testé

- Le jeu tourne dans Chromium sans affichage (Playwright, rendu logiciel SwiftShader), servi par un petit serveur local.
- Les courses sont lancées par les points d'accès de test du jeu (`window.NASDES`).
- La voiture du joueur est confiée à l'IA du jeu. Les courses sont calculées image par image, à 30 images par seconde.
- Les textures sur la carte graphique sont comptées par `renderer.info`. Pour trouver leur origine, j'ai suivi chaque texture envoyée à la carte graphique et chaque texture libérée.
- **Non vérifié** : la sensation de conduite à la main, les images par seconde sur de vrais appareils, iOS et Safari.
