# Les compteurs de la carrière

Un seul nom, un seul symbole et une seule couleur par chose, en français et en anglais. Tout est dans `js/13r-compteurs.js` (`Compteurs`).

| Nom | En anglais | Ce que c'est | À quoi ça sert | Qui en a |
| --- | --- | --- | --- | --- |
| Points | Points | Le championnat, à l'arrivée | Le titre | Tout le monde |
| Pièces à dépenser | Tokens to spend | Gagnées à chaque séance (`dc.dev.pts`) | Elles paient les améliorations de la voiture | Pilote sous contrat |
| Confiance de l'écurie | Team trust | Note sur 100 de ton écurie (`dc.recog[équipe]`) | Garder ton volant (15 au moins), et la catégorie au-dessus (60) | Pilote sous contrat |
| Cote auprès des fans | Fan rating | Note sur 100 du public (`boss.fan`) | De plus gros sponsors, de meilleurs pilotes | Patron de son écurie |
| Ton argent | Your money | La caisse (`career.money`) | Tout ce qui s'achète | Tout le monde |

Un patron n'a ni pièces ni confiance : son argent paie la voiture, et ce sont les fans qui le jugent.

- **Une seule note.** L'ancienne Réputation et l'ancien Moral de l'écurie ne s'affichent plus et ne décident plus de rien pour un pilote. Interviews, conférences,
  publications, scènes du récit et consignes ignorées passent par `Compteurs.trustAdd(career, n)`. `career.rep` et `career.sat` restent dans la sauvegarde
  (calculs internes, anciennes histoires). Dans une ancienne histoire, la note s'appelle « Confiance des écuries ».
- **« Pièce » veut dire monnaie.** Ce qu'on monte sur la voiture s'appelle une « amélioration » (« upgrade »). Une vraie pièce arrachée reste une pièce.
- **En haut de la carrière**, le bandeau (`Compteurs.strip`) montre ces compteurs ; un appui mène à la page où ils servent.
- Montrer un compteur ailleurs : `Compteurs.ic(clé)` pour le symbole, `Compteurs.N[clé]` pour le nom, `Compteurs.why(career, clé)` pour « à quoi ça sert ».

## L'écran d'après-course

`js/15zzzp-bilan.js`, à gauche des résultats d'une carrière (`Game.drawResults`). Un seul bloc animé : ta place, puis les points, les pièces, la note et l'argent
arrivent l'un après l'autre et leurs nombres montent. Chaque ligne dit combien, pourquoi et le total ; un appui l'ouvre : le détail, et à quoi ça sert.

- Les chiffres viennent de `report.career.cnt` : une photo des compteurs (`Compteurs.snap`) avant et après la course, prise dans `Game.settleRace`. Dans le
  détail de l'argent, la somme des lignes fait toujours le total ; une somme sans ligne s'affiche en « Autres » (`Game.bilanMoney`).
- Si l'équipe commande toute seule une amélioration avec ces gains, l'écran le dit (`report.career.auto`). Sinon, il dit combien d'améliorations sont à portée.
- L'animation ne retient jamais le joueur : Entrée continue tout de suite, un appui sur une ligne finit l'animation. Mouvements réduits : tout est là d'un coup.
- Le journal, le pilote du jour, le coach, les temps forts et les commissaires restent dessous.
- Les qualifications disent aussi les pièces gagnées, sous le classement.

Bancs : `carriere-vraie` (partie D : chaque nombre affiché est ce qui a vraiment changé, pilote et patron), `pilote`.
