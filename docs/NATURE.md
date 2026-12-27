# Nature et piste (refonte F1 25, lot 12) — EN COURS

Branche `claude/project-thread-agponm`. État au 27 décembre 2026, 16 h 15.

## Fait dans la branche

- **Arbres** (`js/05pa-arbres.js`) : dix espèces en vrai volume près de la caméra (`LV.R` mètres selon le niveau). Plus loin, une image du même arbre prise sous 8 angles, donc l'arbre ne pivote plus. Tout arbre du jeu passe par `Arbres.add`. `flush` les pose à la fin de `buildWorld`, `step(caméra)` avant chaque rendu.
- **Herbe** : vert naturel dans le shader (`04d-look.js`), brins trois fois plus petits (`15zc-decor.js`).
- **Asphalte** : gris neutre (avant : bleu nuit). Joints, reprises, fissures, stries de gomme et traces de freinage dans `TrackState` (`15zn-matieres.js`).
- **Repères** : `Decors.jalons` (`05pb-decors.js`) pose postes numérotés, oriflammes, tours de télévision et bornes de campagne.

## Reste à faire

1. Regarder les repères en image, jamais vus pour l'instant (sens des numéros, place derrière les protections).
2. Regarder les arbres de nuit, sous la pluie, en écran partagé, dans le rétroviseur, au replay, et sur un circuit de neige, un de palmiers et un de pins parasols.
3. Refaire en volume le saule (`willow`, 05pb-decors.js), les fougères et les arbres en bacs (05h-tracks3.js).
4. Mesurer la fluidité en Hyper Max avant et après, et les budgets de triangles à chaque niveau.
5. Bancs : `image`, `route-1`, `route-2`, `chevauchements`, `tribunes`, `determinism`, `plafonds`. Ajouter au banc `image` : aucun arbre ne pivote, aucun arbre sur la piste.
6. Fusionner main, `statique.js`, `sw-version.js`, `graphify update .`, puis mettre la pull request en ligne.

## Pièges

- `inNear` (JavaScript) et le shader de `farMat` doivent garder la même formule, sinon un arbre disparaît ou se voit deux fois.
- Une couleur d'asphalte écrite ailleurs que dans `def.asph` ou 04-world.js fait des bandes bleues (04c-scenery.js, `rub`).
- Le ruban de `TrackState` ne peut qu'assombrir la piste.
