# Avant la course

Avant chaque course où il y a un choix, un écran montre le ciel, la pluie tour par tour et tes pneus. Le conseil de l'ingénieur est déjà coché : Entrée suffit.

- **La pluie annoncée est celle qui tombe.** Une colonne par tour. Bleu vif : il pleut. Bleu gris : la piste est encore humide.
- **Deux plans comparés** : le plus rapide, puis le meilleur des autres (autre nombre d'arrêts ou autres pneus de départ). Pour chacun : temps de course, tours d'arrêt, usure la plus forte, essence.
- **Pneus du départ** : tu peux en essayer d'autres, le plan se recalcule.
- L'arrêt choisi est ensuite préparé dans le menu rapide.
- Rien à choisir (piste sèche, une seule gomme, pas d'arrêt) : l'écran ne s'ouvre pas.
- Réglage « Écran avant la course » (Réglages, retransmission) : Non, et l'ingénieur choisit.

Pas d'écran en ligne, à deux sur le même écran, dans les défis et quand l'IA conduit ta voiture.

## La pluie dans chaque sport

| Sport | Ce qui se passe |
|---|---|
| Kart | Slicks ou pluie, choisis sur la grille, gardés toute la course, pour tout le monde |
| Rallycross | Pareil, avec des pneus taillés |
| Grand Prix | Slicks, intermédiaires (17 à 45 % d'humidité) ou pluie. Pas d'intermédiaires dans les vieilles époques |
| GT, endurance, tourisme, poids lourds, autres monoplaces | Slicks ou pluie, un arrêt pour en changer |
| Formule électrique | Un seul pneu pour tous les temps : c'est ta conduite qui change |
| Stock-cars et autres séries d'ovale | Pas de course mouillée : l'averse arrête la course (drapeau rouge), la piste est séchée, puis on repart |
| Terre battue | La même chose, la terre est retassée |
| Drift | Semi-slicks : ça glisse plus, moins de fumée, moins de traces |
| Derby, tondeuses, camions monstres | On roule quand même |

## Dans le code

- `js/15zjb-previsions.js` : `Previ.sky` rejoue la météo tour par tour (mêmes règles que `Weather.update`). `Previ.solve` cherche les meilleurs tours d'arrêt et les meilleures gommes.
- Un tour prend (1 / adhérence)^alpha fois plus longtemps. Mesuré sur 60 s de course, neuf cas : kart 0,65 ; tourisme et Grand Prix 0,25.
- `js/15zzzn-avant.js` : l'écran. `G.tyLock` : pneus gardés toute la course (`Tyres.locked`).
- `js/05z-sports.js`, champ `tyres` : `free` (change au stand), `grid` (choisi sur la grille), `one` (un seul pneu).
- `compWet` (`js/04b-phys.js`) : adhérence de chaque gomme selon l'eau. Une nouvelle gomme rainurée a besoin de `sat`, `aqua` et `seche`.
- `RedFlag.plan` et `RedFlag.pluie` (`js/15zzzj-direction.js`) : l'averse des ovales.
- Les bancs sautent cet écran (`fixedres=1`). Pour le garder : `avant=1`.

Banc : `node tools/harness/avant-course.js --out=dossier`.
