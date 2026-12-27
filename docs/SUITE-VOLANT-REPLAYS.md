# Reste à faire : volant, vent, replays, photo (lot 17 de la refonte)

Pause du 27 décembre 2026. En ligne : plafonds (PR 148), sept vues réglables (PR 150, docs/CAMERAS.md), aides séparées (PR 155, docs/AIDES.md).
Rien de ce qui suit n'est commencé dans le code.

## 1. Retour de force du volant

Objectif : sentir le volant se durcir en virage, s'alléger quand l'avant glisse, trembler sur les vibreurs. Réglage de force (0 = coupé) et sens inversable.

- Le navigateur ne sait pas le faire avec l'API manette (elle ne fait que vibrer : `Rumble`, js/15u-ui3.js). La voie possible est WebHID :
  Chrome et Edge sur ordinateur seulement, sur https, après un clic du joueur (`navigator.hid.requestDevice`), puis `getDevices` aux visites suivantes.
- Prévu : nouveau fichier `js/08b-volant.js`, un bouton « Connecter le volant » dans Réglages, Commandes, caché si `navigator.hid` n'existe pas.
- Volants visés d'abord : fabricant 0x046d, famille à commandes de 7 octets, rapport n° 0. Commandes lues dans le pilote Linux `hid-lg4ff.c` :

| Effet | Octets |
|---|---|
| Force constante | `11 08 x 80 00 00 00`, x = 80 : aucune force |
| Recentrage automatique à zéro | `fe 0d 00 00 00 00 00` |
| Tout couper | `f3 00 00 00 00 00 00` (vu dans une bibliothèque pour ce type de volant) |

- Sens, d'après la page WiiBrew sur ces volants : x sous 80 pousse à droite, au-dessus à gauche. À confirmer sur un vrai volant : d'où le réglage de sens.
- Force à calculer : `car.aLat` rapporté à l'adhérence, moins quand `car.lockK` ou la dérive monte, plus les secousses de `Track.kerbAt`. À lisser, à limiter (60 % au départ).
- Sécurité : force remise à zéro en pause, menu, onglet caché, fin de course et fermeture de la page.
- Il faut un vrai volant pour valider. Sans lui, dire que ce n'est pas essayé.

## 2. Bruit du vent

Il existe déjà (js/14b-audio2.js, `wind`), mais ne dépend que de la vitesse et de « vue intérieure ou non ».
Objectif : plus fort en Nez et Embarquées, étouffé en voiture fermée (`Cockpit.closed`), plus faible dans l'aspiration (`car.draft`), avec le vent de face (`Weather.head`).

## 3. Replays gardés

Objectif : garder une course, la retrouver dans une liste après avoir fermé le jeu, la revoir avec toutes les caméras, la supprimer.

- Aujourd'hui, `Replay` (js/09b-replay.js) garde la course en mémoire seulement : 15 positions par seconde et par voiture, 7 ou 9 nombres (`NV`), 16 Mo au plus (8 sur téléphone).
- Prévu : IndexedDB, bouton « Garder ce replay » en fin de course, liste avec circuit, date, sport et taille, nombre limité.
- À enregistrer avec les positions : circuit, sport, époque, liste des voitures (modèle, couleurs, numéro, nom), météo, heure, événements, `base`, version du format.
- Difficulté : rejouer sans course en cours. Il faut remonter le circuit et les voitures avant d'ouvrir le replay, et refuser proprement un circuit d'éditeur supprimé.

## 4. Photo

Objectif : plus de réglages que la rotation, la distance et le zoom actuels (`Photo`, js/09b-replay.js ; `#photo`, index.html).

- Prévu : inclinaison, hauteur, flou d'arrière-plan, luminosité, contraste, couleurs, filtres, cadre, affichage du logo, photo depuis un replay.
- Défaut déjà vu : la hauteur minimale de la caméra est un nombre fixe (`Math.max(0.6, …)`). Sur une portion de circuit sous zéro, elle flotte trop haut : la comparer à la route.

## 5. Vérification finale

- Les sept vues, les aides et la trajectoire en Hyper Max, dans plusieurs sports, ordinateur et téléphone. Déjà vu en Hyper Max : la vue Nez, la Poursuite loin et la trajectoire, une image chacune.
- `superpositions` n'a pas été lancé depuis que le rétroviseur s'affiche dans les vues Nez et Embarquées.
- Pas essayé : vraie manette, vrai volant, vrai téléphone.

## Pièges

- `Replay.on.v` : `BCam.tv` de 09b-replay.js est remplacé par celui de js/15zk-finitions.js.
- Un nouveau réglage va dans `OPT_MAX`, `optDefaults` (js/12-save.js) et `SET_REGROUP` (js/15h-menus.js), sinon il n'apparaît nulle part. `save-migration` vérifie qu'une sauvegarde relue deux fois ne change pas.
- Tout objet qui suit une voiture se met à jour dans `Game.followView`, sinon il reste figé en replay.
- ABS et antipatinage passent par `car.absOff` et `car.tcOff` : absents, la voiture garde sa conduite d'avant (adversaires, bancs).
