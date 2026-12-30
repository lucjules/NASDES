# Kart en salle : ce qui reste

Les lots 18, 19 et 20 sont finis et en ligne. Détail : `SALLES.md`.

Pas essayé : un vrai téléphone, une vraie manette.

## Pièges

- Ne pas mettre une salle dans `D.base` : le défi du jour, la semaine et les coupes changeraient de tirage.
- Une salle n'a pas de classement du monde (`planchers.js` et `arrivees-en-ligne.js` l'ignorent).
- Un kart n'est pas une époque : `Epoques.kinds('kart')`, et `Epoques.ages` faux.
- Angle positif = gauche. La ligne de départ est au milieu de la première droite.
- `plafonds.js` compte tout saut de hauteur : en salle, il roule à 12 et 22 m/s.
- Essai de l'accueil : il attend derrière l'écran de chargement, donc seulement après un vrai appui, ou `Loader.run`. Sans carte graphique, l'écran s'enlève au bout de six secondes et l'accueil est sauté.
