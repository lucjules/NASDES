# OVALIA : reprendre le travail

État au 27 décembre 2026, fin d'après-midi. Le travail a été mis en pause au milieu de la refonte en 21 lots, pour continuer depuis un autre compte.

| Fichier | Ce qu'on y trouve |
| --- | --- |
| Ce fichier | L'objectif, l'état de chaque lot, l'ordre conseillé, le texte à coller |
| [PLAN-21-LOTS.md](PLAN-21-LOTS.md) | Le plan complet, avec les fiches des 25 sports et les images |
| [REGLES-ET-PIEGES.md](REGLES-ET-PIEGES.md) | Les règles du projet et les pièges, à lire avant de coder |

## L'objectif

Un jeu de course qui **fait vivre un pilote**, avec le niveau de soin de F1 25 et des idées à lui. À la fin, on doit pouvoir :

- créer sa petite écurie dès le premier kart, choisir son moteur, puis voir son local grandir de la camionnette au siège ;
- reconnaître chacun des 25 sports à ses gens, sa grille, ses discussions, son arrivée et sa récompense ;
- partir sur dix épreuves sur invitation, et rouler en kart dans six salles, à un et deux étages ;
- comprendre l'écran, les points, la pluie et les pneus sans notice ;
- jouer sans rien voir de faux : ni pièce qui dépasse, ni arbre plat, ni visage plat, ni scène vide.

Le jeu reste beau et fluide en Hyper Max, sur ordinateur d'abord, et jouable au téléphone.

## Où on en est

| Lot | État | Où |
| --- | --- | --- |
| 1. Ce qui gâche l'image | **En ligne** | PR 147 et 152, `docs/IMAGE.md` |
| 2. Caméras | **En ligne**, vérification finale à faire | PR 148 et 150, `docs/CAMERAS.md` |
| 3. Écran de course | Pas commencé | Branche `claude/project-thread-5tfrl2` |
| 4. Avant la course | Pneus pluie au stand **en ligne** ; le reste est **écrit**, à tester | PR 147 ; branche `claude/project-thread-5tfrl2` |
| 5. Personnages | Base en ligne, pas encore visible en jouant. Pilote au volant **commencé** | PR 151 et 153 ; PR 157, branche `claude/project-thread-q3cq2q` |
| 6. Création d'écurie | Moteur et châssis **en ligne** ; les huit étapes sont **écrites**, à tester | PR 149 ; branche `claude/project-thread-w97wp3` |
| 7. Points | Pas commencé |  |
| 8. Discussions, kart | **Commencé** | PR 161, branche `claude/project-thread-hs2r8c`, `docs/SCENES.md` |
| 9. Arrivées, première partie | **Commencé** : kart seulement | PR 159, branche `claude/project-thread-xhsrfc`, `docs/ARRIVEES.md` |
| 10. Arrivées, deuxième partie | Pas commencé | Même branche que le lot 9 |
| 11. Avant le départ | Pas commencé | |
| 12. Nature et piste | **Commencé**, bien avancé | PR 158, branche `claude/project-thread-agponm`, `docs/NATURE.md` |
| 13. Épreuves, première partie | **Écrit**, tests à finir puis à mettre en ligne | PR 162, branche `claude/project-thread-1as51q`, `docs/EPREUVES.md` |
| 14. Épreuves, deuxième partie | Pas commencé | Fin de `docs/EPREUVES.md`, même branche |
| 15. Ton local | Pas commencé | |
| 16. Discussions, autres sports | Pas commencé | `docs/SCENES.md`, branche du lot 8 |
| 17. Aides, volant, replay | Aides **en ligne** ; volant, vent, replays gardés et photo pas commencés | PR 155, `docs/AIDES.md` ; PR 156, branche `claude/project-thread-tx0lot`, `docs/SUITE-VOLANT-REPLAYS.md` |
| 18. Kart en salle, un étage | **Écrit**, tests à finir puis à mettre en ligne | Branche `claude/project-thread-evzbdw`, `docs/SALLES.md` |
| 19. Kart en salle, deux étages | Pas commencé | |
| 20. Variété du kart | Pas commencé | |
| 21. Contrôle final | À faire quand tout est en ligne | Voir plus bas |
| Tests plus rapides | Premier gain en ligne | PR 154, fin de `docs/TESTS-RAPIDES.md` |

« Quand c'est réussi » est écrit pour chaque lot dans le tableau de [PLAN-21-LOTS.md](PLAN-21-LOTS.md#le-plan-de-refonte). Un document cité avec une branche se lit sur cette branche : `git show origin/<branche>:docs/<fichier>`.

**Les pull requests en brouillon ne doivent pas être fusionnées telles quelles.** Elles laisseraient le jeu à moitié changé.

## Ce qui reste, lot par lot

### Lot 2 : caméras
Regarder les sept vues en Hyper Max, dans plusieurs sports, sur ordinateur et téléphone. Relancer le banc `superpositions` : le rétroviseur s'affiche maintenant dans les vues Nez et Embarquées.

### Lots 3 et 4 : écran de course et avant-course
Le choix des pneus pluie au stand est en ligne (PR 147). L'écran d'avant-course (ciel, pluie tour par tour, deux plans comparés) et la pluie par sport sont écrits, mais **pas encore envoyés sur GitHub au moment de cette note** : regarder la branche `claude/project-thread-5tfrl2` et les pull requests ouvertes.

Reste pour l'écran (lot 3) : chaque information une seule fois, éléments à couper et à déplacer, centre libre, écran presque vide en cockpit. Défauts connus :
- « Dernier / Meilleur » vides et écran du volant faux en qualifications (place, T1/50) ;
- en Cockpit, en virage serré, le bras passe devant l'écran et l'arceau est coupé ;
- l'époque 2026 affiche encore des mots de l'ancien système (DRS).

### Lot 5 : personnages
1. PR 157 : le kart est bon. Corriger le midget et le sprint car, où le bassin et une main percent la carrosserie.
2. Vérifier la tondeuse, le cockpit, le Kart fun, le garage, le replay et l'écran partagé. Lancer les bancs, compléter `docs/PERSONNAGES.md`, fusionner.
3. Remplacer les mécaniciens du garage, les équipes aux stands, puis les pilotes des voitures fermées et des monoplaces.
4. Visage du joueur : réglage à l'écran et sauvegarde (`driver.corps`, lu par `Profils.joueur`), à accorder avec le lot 6.
5. Mesurer la fluidité. Piège : `js/06k-pilotes.js` reste juste avant `js/17-pwa.js` dans `index.html`.

### Lots 6 et 7 : écurie et points
Le choix du moteur et du châssis est en ligne (PR 149). La création de l'écurie en huit étapes, avec le départ en kart, est écrite sur la branche `claude/project-thread-w97wp3` : il reste les derniers essais et la mise en ligne. Vérifier que les anciennes carrières continuent. Le lot 7 (quatre compteurs clairs, un seul écran après la course) n'est pas commencé.

### Lots 8 et 16 : discussions en 3D
1. PR 161 : trouver pourquoi l'image reste noire quand la scène tourne toute seule. C'est peut-être un vrai défaut.
2. Regarder et corriger chaque lieu du kart en Hyper Max. Un seul essai a été fait, aux Tilleuls, en qualité basse.
3. Mettre en scène la saison de kart et corriger ses textes : « six manches » quand il y en a cinq, et le champagne « pour les grands ».
4. Mettre le kart en ligne, puis faire les autres sports, chacun avec son lieu, ses gens et son histoire.

### Lots 9 et 10 : arrivées
1. PR 159 : corriger le kart (phrase cachée par la bande du bas, parents devant les pilotes) et le banc `arrivees`, qui déclenche l'anti-triche.
2. Regarder la 2e place, la 9e et l'abandon : écrits, jamais vus.
3. Écrire les 24 autres fiches. Pour l'instant, ces sports prennent l'arrivée du kart. Se servir de `Profils` (en ligne) à la place de `Gens`.
4. Anglais, nuit, pluie, téléphone, bancs, puis mise en ligne.

### Lot 11 : avant le départ
Rien n'est codé. Prégrille et grille habitée selon chaque sport, vrai garage en qualifications, arrêts aux stands revus en images, et un bouton pour passer tout ce qui retarde le départ. Commencer par la grille (`js/15zzh-tele.js`, `docs/PRESENTATION.md`), puis le garage (`docs/QUALIFICATIONS.md`). Utiliser `Profils`. Peu de personnages détaillés : la marge de triangles est faible.

### Lot 12 : nature et piste
1. PR 158 : regarder les repères des lignes droites (postes numérotés, drapeaux, tours de télévision), jamais vus.
2. Regarder les arbres de nuit, sous la pluie, en écran partagé, dans le rétroviseur et au replay.
3. Refaire en volume les saules, les fougères et les arbres en bacs.
4. Mesurer la fluidité en Hyper Max, lancer les bancs (aucun lancé), mettre en ligne.

### Lots 13 et 14 : épreuves sur invitation
1. PR 162 : remettre à jour sur main, finir les bancs `podium`, `trophees`, `journal` et `ui-en-1`, fusionner. Les 24 Heures des Peupliers, le Trophée des Glaces et la Nuit de la Terre se courent déjà du début à la fin.
2. Ajouter les sept autres : 500 du Grand Ovale, Montée du Belvédère, Duel des As, Ronde des Anciennes, 6 Heures des Tondeuses, Tour des Géants, Derby d'Hiver.

### Lot 15 : ton local
Pas commencé. Cinq niveaux visibles, de la camionnette au siège, qui remplacent les pages de texte. À faire après les lots 6 et 7.

### Lot 17 : volant, vent, replays, photo
Retour de force (Chrome et Edge sur ordinateur, à valider avec un vrai volant), vent selon la vue, replays gardés après avoir fermé le jeu, réglages photo. Les étapes précises sont dans `docs/SUITE-VOLANT-REPLAYS.md` (PR 156).

### Lots 18 à 20 : kart en salle
1. Branche `claude/project-thread-evzbdw`, `docs/SALLES.md` : la Halle aux Palettes, le Vieux Cinéma, le kart électrique et la soirée en salle sont écrits. Finir les tests, puis mettre en ligne.
2. Lot 19 : donner un vrai numéro d'étage à chaque morceau de piste. Aujourd'hui le moteur n'accepte qu'un pont par circuit (`Track.bridge`). Puis le Parking Moins-Deux et l'Usine Haute. Contrôler que les autres circuits n'ont pas changé.
3. Lot 20 : Grande Serre, Hangar Ouvert, mini-kart, kart d'endurance, soirées d'hiver. La Nuit des Deux Étages passe par le système d'invitations du lot 13.

### Tests
Accélérer `contexte`, `effets`, `public`, `garage`, `modeles`, `sechage`. Chercher un défaut rare : au petit téléphone, avec l'affichage façon télé, le bouton BOOST a touché le bouton MENU une fois sur trois. But : un passage complet en moins de 30 minutes.

## Le contrôle final (lot 21)

Une fois tout en ligne, une session neuve joue une partie entière **par sport**, en Hyper Max, les fiches de [PLAN-21-LOTS.md](PLAN-21-LOTS.md) à la main :

1. création d'écurie, discussion, avant-course, grille, course dans chaque vue, arrêt, arrivée, points ;
2. avec et sans pluie, de jour et de nuit, bien classé, mal classé et en abandon ;
3. les dix épreuves sur invitation, les six salles, une ancienne sauvegarde, l'anglais, le téléphone ;
4. chaque ligne du tableau des 21 lots, et chaque défaut de la partie « Tes défauts », vus en image ;
5. à la fin, une liste honnête de ce qui reste et de ce qui n'a pas pu être essayé.

## Ordre conseillé

1. Mettre en ligne ce qui est presque prêt : épreuves (13), kart en salle (18), création d'écurie (6), avant-course (4).
2. Finir les personnages (5), car les lots 8 à 11 en dépendent.
3. Arrivées (9, 10), discussions (8, 16), grille et garage (11), nature (12).
4. Le reste de l'écurie (7, 15), des épreuves (14), du kart en salle (19, 20) et le lot 17.
5. Le contrôle final (21).

## Texte à coller dans le nouveau compte

Avant : connecter GitHub (compte propriétaire du dépôt) et ouvrir le dépôt `lucjules/NASDES`.

> Reprends le travail sur mon jeu OVALIA, dans le dépôt `lucjules/NASDES`. Il a été mis en pause au milieu d'une refonte en 21 lots, et tu n'as aucun souvenir de ce travail.
>
> Lis d'abord sur main `docs/reprise/REPRISE.md`, puis `docs/reprise/REGLES-ET-PIEGES.md` et `docs/reprise/PLAN-21-LOTS.md`. Regarde ensuite les pull requests ouvertes : c'est le travail commencé, garde-le et termine-le, ne le recommence pas.
>
> J'ai déjà donné mon feu vert pour tout le plan. Prends les décisions toi-même et avance dans l'ordre conseillé, avec plusieurs chats si c'est possible. Tu peux fusionner toi-même une pull request quand tu l'as vérifiée dans le jeu. Mets `docs/reprise/REPRISE.md` à jour à chaque lot terminé. Termine par le contrôle final du lot 21, puis fais-moi une liste honnête de ce qui reste.
>
> Réponds-moi en français simple et court.

Si le nouveau compte utilise un projet, coller aussi la partie 1 de `REGLES-ET-PIEGES.md` dans ses instructions.
