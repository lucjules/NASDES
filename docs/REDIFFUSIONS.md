# Caméras de la rediffusion

Le bouton « Caméra » passe par cinq vues : Auto, Poursuite, TV, Hélico, Embarquée. « Auto » change de plan toutes les 8 secondes
(TV, embarquée, hélico, poursuite) et coupe vers la TV pour montrer un choc.

## Hélico (`BCam.heli`, js/09b-replay.js)

- Avant : à 84 m, 50° de champ, la même distance pour un kart et un camion. Les voitures étaient minuscules.
- Maintenant : à 56 m, au téléobjectif réglé sur la longueur du véhicule. La voiture suivie prend environ 15 % de la hauteur de l'image.
- L'hélicoptère reste du côté intérieur du circuit (`BCam.side`) : de l'autre côté, le toit des tribunes cachait la voiture
  la moitié du temps sur les ovales et la terre.
- En ville, il monte presque au-dessus de la piste là où un immeuble cacherait la voiture (`BCam.heliEl`, js/15zk-finitions.js).
- Paramètre `k`, le recul : 1 plan serré, `START` pour le départ dans le résumé, `WIDE` pour l'ancienne vue large. `WIDE` reste
  utilisé pour conduire en vue Hélico (il faut voir la route devant) et pour l'avant-course (météo, stratégie).
- Au téléobjectif, les numéros et les logos restent affichés aux niveaux graphiques bas (`CarFar`, js/15zzk-robustesse.js).

## Embarquée (`BCam.onboard`)

- Sur le toit, ou derrière le casque des monoplaces ; sous l'aileron des sprint cars ; sur une perche pour les karts et les tondeuses.
- La place est mesurée une fois par carrosserie (`BCam.mount`) : une nouvelle voiture n'a rien à régler.
- Elle penche avec la caisse, sauf si « Réduire les mouvements » est actif. Voiture sur le toit : on passe en poursuite.

## Vérifier

`node tools/harness/rediffusion.js --disc=gp,fe --shots=/tmp/vues`
