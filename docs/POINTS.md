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
