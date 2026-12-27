# Écurie, points, local (lots 6, 7 et 15)

## Fait
- **Moteur et châssis au choix, sport par sport** (PR 149). Notice : `docs/CARRIERE.md`, « Moteur et châssis ». Banc : `mon-ecurie`.
- **Créer son écurie en huit étapes** (lot 6, PR 166). Notice : `docs/CARRIERE.md`, « Créer son écurie ». Code : `js/15zzzo-creation.js`, `js/13q-toi.js`,
  `js/15zl-accueil.js`. Bancs : `creation`, `patron-ui`. Carrières d'avant (pilote en stock-car et en kart, patron en GT sans blason ni moteur) ouvertes et
  courues jusqu'à l'arrivée : elles restent dans leur sport.

Peut attendre : le sigle et le blason sur l'écran de course.

## Pas commencé : lot 7, les points
Un seul nom par chose : « Points » (championnat), « Pièces à dépenser » (points de développement, avec leur symbole), « Confiance de l'écurie »
(Reconnaissance sur 100, qui absorbe Réputation), « Argent ». Après la course, un seul écran animé : la place, les points, puis les pièces gagnées et pourquoi.
Où : `drawResults` et `resGains` dans `js/15-game.js`, `Pilote.dcOf(c).dev.pts`, `Career2.mark` et `Career2.gains`, `docs/ARGENT.md`.
But : tu sais dire ce que tu as gagné et à quoi ça sert.

## Pas commencé : lot 15, le local en cinq niveaux
À la place des pages de texte, cinq lieux visibles : 1 camionnette et tente (mécano, caisse à outils, glacière) ; 2 garage loué (établi, deux mécaniciens, première coupe) ;
3 atelier (bureau, salle de pièces, camion à tes couleurs) ; 4 usine (soufflerie, simulateur, vitrine avec toutes tes voitures) ; 5 siège (hall, musée, visiteurs, terrasse sur la piste d'essai).
Les travaux se voient : ouvriers, bâches, puis la nouvelle pièce.
Où : `BoxDecor.build` et `kit` dans `js/06f-garage.js` (trois niveaux aujourd'hui), `tierOf`, `setTier` et `gens` dans `js/15zl-accueil.js`, cartes dans `js/15zzzd-ecurie.js`, niveau d'usine `c.rd.fac`.
But : tu te promènes dans ton écurie au lieu de lire des listes.

## Pièges
- Nouveau champ de carrière : le nettoyer dans `js/12-save.js` ou `Career2.sanitize`, et l'ajouter à `save-migration.js`.
- Dans l'atelier, les personnages passent par `gens()` : une liste par image, le corps est refait seulement si sa fiche change.
- La classe CSS `.sp` existe déjà : les cartes de partenaire sont en `.ncspo`.
- Le menu titre reste derrière l'assistant sans `hideTitle()`.
- Dans un script d'essai, appeler `G.setMode('career')` avant `G.startRace`.
