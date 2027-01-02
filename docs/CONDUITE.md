# La conduite (grande refonte 1.1)

Deux conduites seulement, au lieu de trois. Une sauvegarde en « Simulation » ou en « Réaliste » passe en Réaliste.

| | Facile | Réaliste |
|---|---|---|
| Vitesse de pointe et poids | la vraie catégorie | la vraie catégorie |
| Adhérence, freins, reprises | aux deux tiers de la vraie fiche, toujours un peu mieux que la vraie | la vraie fiche |
| Les pneus préviennent | 20 % plus tôt | comme en vrai |
| Une fois lâchés, ils perdent | moitié moins | 5 à 17 % |
| Essence, chaleur des pneus | non | oui |
| Herbe collée aux pneus | partie en 100 m | partie en 220 m |

Le contre-la-montre se court toujours en Facile : tout le monde a la même voiture. Les records d'avant sont gardés dans « Records »,
avec la mention « avec l'ancienne conduite » ; un nouveau compte commence, sinon les vieux temps seraient imbattables.

## Ce que fait la voiture

- **Le pneu a un angle** (`P.ap`, en degrés). Jusqu'à cet angle il accroche de plus en plus, il chante, la caisse se tourne un peu. Après,
  la voiture glisse, puis elle part si on insiste. Avant, elle ne glissait pas du tout, puis tout d'un coup.
- **Le poids bascule** (`car.lt`). Freiner ou lever le pied fait plonger la voiture dans le virage ; plein gaz, elle élargit.
- **L'avant décroche le premier.** Volant à fond, la voiture glisse de l'avant et prévient. Un tête-à-queue reste possible sans les aides.
- **Les vibreurs** font sauter les roues : plus la suspension est dure, plus on perd d'adhérence (`P.kerb`).
- **L'herbe** freine fort quand on arrive vite, peu quand on repart.
- **Frotter** une portière ne fait plus partir les deux voitures dans le mur ; un gros choc, si.
- **Drift** : volant relâché, la voiture se remet droite toute seule.

## La fiche des 25 catégories

`js/05ca-conduite.js` : une ligne par catégorie (angle du pneu, temps de réponse, poids, vibreurs, puissance) et ce que le joueur lit.
`Conduite.fiche(id)` rend `{ mots, phrase, notes }`, les notes vont de 1 à 5 (vivacité, glisse, poids, freins, aspiration).
Les performances (pointe, 0 à 100, freinage, adhérence, masse) sont dans `js/05m-reel.js`.

## Les adversaires

Ils ont la même physique que toi. `capRoute(car)` donne la direction vraiment suivie : la caisse a toujours un petit angle en virage.
Pour viser, ils retirent l'angle que la voiture doit avoir dans ce virage (`angK`, `js/10-ai.js`).

## Vérifier

- `node tools/harness/conduite.js` : les 25 fiches, le volant à fond avec les aides, et une course finie dans chaque catégorie et chaque conduite.
- `node tools/harness/real-bench.js` : les chiffres face à la vraie fiche.
- `node tools/audit/tours-vrais.js --ecrire` : à relancer après tout changement de vitesse ou d'adhérence (5 minutes).
- `node tools/audit/sols-vrais.js --ecrire` : à relancer juste après, pour les temps sur neige, glace, boue, sable, gravier et herbe (un quart d'heure).
