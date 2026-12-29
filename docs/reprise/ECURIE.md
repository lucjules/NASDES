# Écurie, points, local (lots 6, 7 et 15)

Tout est fait. Ce fichier garde seulement les pièges.

- **Moteur et châssis au choix, sport par sport** (PR 149). Notice : `docs/CARRIERE.md`, « Moteur et châssis ». Banc : `mon-ecurie`.
- **Créer son écurie en huit étapes** (lot 6, PR 166). Notice : `docs/CARRIERE.md`, « Créer son écurie ». Code : `js/15zzzo-creation.js`, `js/13q-toi.js`,
  `js/15zl-accueil.js`. Bancs : `creation`, `patron-ui`.
- **Les points** (lot 7, PR 172 et 173). Notice : `docs/POINTS.md`. Banc : `carriere-vraie`.
- **Le local en cinq niveaux** (lot 15, PR 176). Notice : `docs/LOCAL.md`. Banc : `local`.

Peut attendre : le sigle et le blason sur l'écran de course.

## Pièges
- Nouveau champ de carrière : le nettoyer dans `js/12-save.js` ou `Career2.sanitize`, et l'ajouter à `save-migration.js`.
- Dans l'atelier, les personnages passent par `gens()` : une liste par image, le corps est refait seulement si sa fiche change.
- La classe CSS `.sp` existe déjà : les cartes de partenaire sont en `.ncspo`.
- Le menu titre reste derrière l'assistant sans `hideTitle()`.
- Dans un script d'essai, appeler `G.setMode('career')` avant `G.startRace`.
