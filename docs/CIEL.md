# Le ciel pendant la course

Code : `js/04b-phys.js` (`Weather`), `js/15l-ambiance.js` (`skyPath`, `Amb`). Banc : `node tools/harness/ciel.js`.

## Pluie

- Météo **Variable** : réglage d'origine de la course rapide. Trois courses sur dix sont mouillées : le plus souvent la pluie arrive pendant la course (entre 20 et 60 % de sa durée), parfois la piste est mouillée au départ et sèche.
- **Toujours annoncée** : le ciel se couvre une minute avant ; un message et l'ingénieur préviennent un tour et demi avant les gouttes (30 s au moins) ; la ligne météo compte les tours. La prévision d'avant-course peut se tromper d'un peu, ou annoncer une averse qui ne vient pas, jamais en oublier une.
- Une sauvegarde d'avant ce changement passe une fois de Sec à Variable ; « Sec » choisi ensuite est gardé. Les courses préférées gardent leur météo.
- Séries qui ne courent pas mouillé (ovales, terre) : l'averse interrompt la course, comme avant (docs/DIRECTION-DE-COURSE.md).

## Heure

L'heure avance dans toutes les longues courses : carrière, course rapide, en ligne, défi du jour, endurance.

| Durée de la course | Ce qui change (départ de jour) |
|---|---|
| moins de 4 min | rien |
| 4 à 10 min | jour, puis fin d'après-midi |
| 10 à 30 min | jusqu'au crépuscule |
| 30 min et plus | jusqu'à la nuit |

Partie de nuit, la course finit à l'aube, puis de jour. Réglage « L'heure avance » (course rapide, réglages avancés) : longues courses, toujours, jamais. Les salles gardent leur éclairage. L'endurance garde son propre horaire, heure par heure.
