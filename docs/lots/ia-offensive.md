# IA plus rapide et plus offensive (décembre 2026)

> Daté : décembre 2026. L'état actuel est dans [ADVERSAIRES.md](../ADVERSAIRES.md).

Retour du joueur : « adversaires trop sages, trop lents ». Banc : `node tools/audit/attaque.js`.

## La cause
- Toute voiture qui freinait pour un virage 50 m devant passait pour une voiture accidentée. L'IA quittait sa ligne pour « l'éviter », ratait le virage et repartait 30 à 60 m derrière. Une voiture un peu plus rapide ne doublait donc presque jamais.
- Elle déboîtait à 25 m, trop loin, au lieu de rester dans l'aspiration.
- Une seule voiture à 22 m devant suffisait à lui faire quitter la ligne de course.

## Ce qui change (`js/10-ai.js`)
- `normalPace` : une voiture à l'allure normale pour l'endroit n'est plus un danger. Les vraies épaves le restent.
- Attaque au bon moment : avec un surplus de vitesse en ligne droite, ou collée à l'approche d'un freinage, par l'intérieur. Sinon elle reste sur la ligne, dans l'aspiration. Les superspeedways gardent la course en peloton.
- Elle suit de plus près, freine plus tard quand elle plonge (selon son agressivité), renonce plus vite si ça ne passe pas et réessaie plus tôt.
- Avant de déboîter, elle regarde aussi le chemin, pas seulement le couloir visé : elle ne coupe plus la route à une voiture juste derrière (en Grand Prix urbain, un léger contact envoyait les deux dans le mur, banc `direction.js`).
- Roue contre roue, 2,5 % de marge en virage pour garder son couloir. Freinage d'urgence déclenché plus tôt.

## Niveaux (`js/01-config.js`)
- Fidélité à la ligne : Facile 0,60 → 0,64, Normal 0,85 → 0,91, Difficile 0,95 → 0,97.
- Carrière : elle suit ces niveaux. Les divisions gardent leur allure (0,96 et 0,98) : relevées à 0,975 et 0,99, un très bon pilote de Midget finissait 5e en Régionale et ne montait qu'à la saison 3 (banc `pilote.js`).

## Limites connues
- Contre un pilote presque aussi rapide qui ne laisse jamais de place, l'IA attaque mais passe rarement.
- En mode Réaliste, l'IA garde ses anciennes distances (les freinages sont longs) : le peloton roule plus vite, avec un peu moins de chocs, mais les duels à deux restent difficiles à gagner.
