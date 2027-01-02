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
- **Drift** : volant relâché, la voiture se remet droite toute seule. Tout le reste est dans `docs/DRIFT.md`.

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

## Les sensations

- **Flaques** (`TrackState.flaqueAt`, `js/15zn-matieres.js`) : environ une tous les 45 m, toujours aux mêmes endroits sur un circuit. En virage elles sont
  à côté de la bonne ligne, en ligne droite elles peuvent être en plein dessus. À partir de 80 km/h la voiture flotte : il reste 62 % de l'adhérence en
  slicks, 86 % en pneus pluie. La flaque disparaît quand l'endroit sèche. Mouillée, la trajectoire gommée glisse un peu : ça accroche mieux à côté.
- **Pluie** : par forte pluie on voit à 580 m au lieu de 2 900 m, et l'eau levée par les autres cache la route. Une averse est toujours annoncée ; une fausse
  alerte reste possible.
- **Poids** : la caisse est posée sur des ressorts (`syncCar`). Une voiture molle balance, un kart ne bouge pas. Un gros choc la secoue.
- **Vitesse** : le champ de vision s'ouvre aussi selon ce que la voiture sait faire, un kart à fond semble donc rapide. La caméra recule à l'accélération
  et se rapproche au freinage.
- **Manette** : elle frémit quand les pneus arrivent à leur limite, quand l'ABS travaille et dans une flaque. Rien de plus sur téléphone.
- **Vues** : proche, loin, nez, cockpit, embarquée, puis embarquée décalée et capot. Le cockpit ne tremble que sur les vibreurs et dans les chocs.
- **Flashbacks** : trois par course pour un nouveau joueur, réglable. **Boîte manuelle** : proposée une seule fois, après trois podiums.

Vérifier : `node tools/harness/sensations.js`

## Classements du monde

Le 2 janvier 2027, les classements étaient vides : il n'y avait aucun ancien temps à effacer. `docs/supabase/ovalia-9-nouvelle-conduite.sql` met seulement à jour les temps de référence et les temps impossibles à battre, et garde les anciennes valeurs dans `ovalia_refs_avant_2027`. Appliqué et vérifié le 2 janvier 2027.

Revenir en arrière :

```sql
insert into public.ovalia_refs select * from public.ovalia_refs_avant_2027
  on conflict (board) do update set ref_ms = excluded.ref_ms, min_ms = excluded.min_ms, vmax = excluded.vmax, len_m = excluded.len_m;
```

Pour que l'ancien état ait un sens, il faut aussi remettre l'ancienne conduite dans le jeu.
