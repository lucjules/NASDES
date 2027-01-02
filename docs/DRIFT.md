# Le drift, refait de zéro (janvier 2027, fil 2.6)

Demande : « C'est un enfer » (1/5), tout recommencer. Facile à lancer, facile à remettre droite, dur à bien noter.

## Conduire (`js/05cb-drift.js`)
- **Lancer** : tourner + frein à main (Espace, bouton B de la manette, FREIN au doigt), ou les gaz avec le volant bien tourné.
- **Tenir** : garder le volant vers l'intérieur et les gaz. Plus on tourne, plus elle se met en travers.
- **Sortir** : lâcher le volant. Elle se remet droite toute seule en moins d'une seconde, dans le sens de la route.
- **Enchaîner** : tourner de l'autre côté, elle bascule.
- Facile : la route guide beaucoup, la glisse freine quand on arrive trop vite, un petit choc ne fait pas partir en toupie.
  Réaliste : moins d'aide, plus d'angle, tête-à-queue si on garde le frein à main trop longtemps.
- La caméra regarde où la voiture va, plus où pointe le capot.
- Ailleurs qu'en drift, la touche du frein à main freine comme avant.

Causes de l'ancien « enfer » : volant lâché, la trajectoire continuait de tourner vers l'intérieur ; la caméra suivait la caisse ;
le moindre choc partait en toupie ; une seule faute annulait toute la note ; pas de frein à main.

## Points (le même barème pour tous)
- Points par seconde selon l'angle (plein de 36 à 58°) et la vitesse, jusqu'au double à moins de 2,4 m d'un mur.
- Chaque virage enchaîné monte le multiplicateur, jusqu'à ×5. Après 2,2 s tout droit, l'enchaînement est encaissé.
- Faute (sortie, tête-à-queue, choc) : la moitié de l'enchaînement est gardée en Facile, rien en Réaliste. Le reste est acquis.
- Note sur 100 : points par mètre, comparés à un passage de référence calculé sur le tracé (`Drift.par`). Bronze 40, argent 60, or 75, platine 90.

## Formats (`js/15zzzs0-drift-jeu.js`, menu Course rapide)
Solo (par défaut), côte à côte, duel (deux manches, rôles inversés, belle à 2 points près), équipe à deux contre deux, parcours libre.
Carrière : toujours le duel du tableau de 16. En ligne : les points, avec les règles du salon.
Le choix est `quick.last.drf` (absent = solo). Leçon, meilleurs enchaînement et notes : `meta.dr = { l, c, n }` ; médailles : `meta.medals['dr:circuit']`.

## Leçon
Quatre gestes, un par un, au premier drift en solo ou en parcours libre ; puis plus jamais.

## Vérifier
`node tools/harness/drift.js` : un débutant simulé (clavier, un quart de seconde de retard) enchaîne trois virages en 5 à 30 s.
Pas essayé : vraie manette, vrai téléphone, avis de la personne.
