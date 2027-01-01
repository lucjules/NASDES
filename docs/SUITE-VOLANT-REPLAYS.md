# Reste à faire : volant, vent, replays, photo (lot 17 de la refonte)

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


Pause du 27 décembre 2026. En ligne : plafonds (PR 148), sept vues réglables (PR 150, docs/CAMERAS.md), aides séparées (PR 155, docs/AIDES.md).
Chaque partie faite renvoie à son document.

## 1. Retour de force du volant

Fait, essayé avec un faux volant seulement : voir `docs/VOLANT.md`, dont « À faire avec un vrai volant ».

## 2. Bruit du vent

Fait : voir `docs/SON.md`, « Le vent ».

## 3. Replays gardés

Fait : voir `docs/REPLAYS.md`.

## 4. Photo

Fait : voir `docs/PHOTO.md`.

## 5. Vérification finale

- Les sept vues, les aides et la trajectoire en Hyper Max, dans plusieurs sports, ordinateur et téléphone. Déjà vu en Hyper Max : la vue Nez, la Poursuite loin et la trajectoire, une image chacune.
- `superpositions` n'a pas été lancé depuis que le rétroviseur s'affiche dans les vues Nez et Embarquées.
- Pas essayé : vraie manette, vrai volant, vrai téléphone.

## Pièges

- `Replay.on.v` : `BCam.tv` de 09b-replay.js est remplacé par celui de js/15zk-finitions.js.
- Un nouveau réglage va dans `OPT_MAX`, `optDefaults` (js/12-save.js) et `SET_REGROUP` (js/15h-menus.js), sinon il n'apparaît nulle part. `save-migration` vérifie qu'une sauvegarde relue deux fois ne change pas.
- Tout objet qui suit une voiture se met à jour dans `Game.followView`, sinon il reste figé en replay.
- ABS et antipatinage passent par `car.absOff` et `car.tcOff` : absents, la voiture garde sa conduite d'avant (adversaires, bancs).
