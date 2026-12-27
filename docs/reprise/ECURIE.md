# Reprendre : écurie, points, local (lots 6, 7 et 15)

Branche `claude/project-thread-w97wp3`. Mis en pause le 27 décembre 2026 à la demande de dbvdc.

## Fait et sur main
- **Moteur et châssis au choix, sport par sport** (PR 149). Notice : `docs/CARRIERE.md`, « Moteur et châssis ». Banc : `mon-ecurie`.

## Commencé : lot 6, créer son écurie (cette branche, en brouillon)
Les huit étapes marchent en jeu : toi (visage, corps, âge), passé, écurie et blason, couleurs, moteur, châssis à essayer en piste, partenaire, bâche.
Toute nouvelle carrière commence en kart. Notice : `docs/CARRIERE.md`, « Créer son écurie ». Code : `js/15zzzo-creation.js`, `js/13q-toi.js`, `js/15zl-accueil.js`.

Essais bons : creation, mon-ecurie, save-migration, ecuries, recit-1, intersaison-1, achats, ui-fr-1 à 3. `patron-ui` échoue encore : sa partie 1 se bloque sur un clic (page.click, `b.name`), à la suite de la nouvelle création ; cause pas encore cherchée.

Avant de fusionner :
1. Mettre la branche à jour sur main, puis `node tools/harness/statique.js`.
2. Lancer les essais restants : `node tools/harness/tout.js --bancs=recit-2,intersaison-2,pilote-1,pilote-2,pilote-3,garage,menu-carriere,developpement,carriere-vraie,journal,ecurie,patron,ui-en-3 --par=3`.
3. Brancher le niveau choisi sur les aides : `startNewCareer` (15zzzo) ne règle pas `opt.assist`, `opt.brakeA`, `opt.rline`. À décider selon `CFG.career.levels`.
4. Ouvrir une carrière d'avant (pilote, puis patron sans blason ni moteur) et finir une course : elle doit continuer dans son sport.
5. Regarder sur téléphone la bâche et les trois partenaires avec le nouveau corps.
Peut attendre : le sigle et le blason sur l'écran de course.

But : un nouveau joueur a son écurie en cinq minutes sans lire de notice.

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
