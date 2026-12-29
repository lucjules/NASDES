# La piste qui sèche

Avant, toute la piste séchait d'un bloc en deux minutes. Maintenant, elle sèche peu à peu, d'abord là où passent les voitures.

## Ce que tu vois et ressens

- **Après l'averse**, les pneus chassent l'eau. Une bande sèche apparaît sur la trajectoire en une à deux minutes. Les bords restent mouillés trois à six minutes, selon le soleil, le vent et la température.
- **Sur la bande sèche**, les slicks accrochent bien. Un écart pour doubler te remet dans l'humide : ça glisse.
- **Les pneus pluie** fondent sur le sec. Rouler dans l'humide en ligne droite les épargne.
- **À l'écran**, l'asphalte mouillé brille et la partie sèche reste mate. Les flaques rétrécissent. Les gerbes d'eau et le bruit des pneus suivent l'endroit où roule la voiture.
- **Les adversaires** reprennent des slicks chacun à son moment : l'agressif tente tôt, le prudent attend. Ils ne s'arrêtent plus pour gagner un ou deux tours.
- **Au stand**, sans choix de ta part, l'équipe suit la piste : pneus pluie au-dessus de 30 % d'humidité, slicks en dessous ; en Grand Prix, intermédiaires de 17 à 45 %, pluie au-delà. Tu peux préparer des pneus pluie avant l'averse, ils seront gardés. Un vieux choix de slicks est corrigé quand la pluie arrive (`Strat.autoComp`, banc `pneus-pluie`).
- **Aucun nouveau message.** La page Météo de l'écran multifonction (MFD) ajoute une ligne « Trajectoire » pendant le séchage.

![Sous la pluie, puis la bande qui sèche](piste/mouillee-puis-seche.jpg)

## Météo

| Réglage | Effet |
|---|---|
| Sec | Jamais de pluie |
| Variable | La pluie peut arriver. Une averse sur quatre finit au départ : la piste sèche pendant la course |
| Pluie | Il pleut du début à la fin |
| Éclaircie | Nouveau. Départ mouillé, la pluie cesse dans les 30 premières secondes, puis la piste sèche |

## Dans le code

- `Weather.wet` (`js/04b-phys.js`) : eau hors trajectoire. `Weather.dry` : part déjà séchée du meilleur passage. `Weather.lineWet()` : humidité de la trajectoire, à utiliser pour choisir une gomme ou ouvrir le DRS.
- `TrackState` (`js/15zn-matieres.js`) tient la carte : 16 cases en travers, une rangée tous les 2 m environ. `wetAt(car)` (`js/05-car.js`) donne l'humidité sous une voiture.
- La chaussée porte sa place sur la piste (attribut `aTk`, `js/04-world.js`). Le shader du décor (`WETFX`, `js/04d-look.js`) y lit la carte.
- Jeu en ligne : chaque joueur calcule sa carte. L'arbitre prend la valeur la plus favorable, pour ne punir personne à tort.
- Règle des deux gommes : levée dès que la course a été mouillée.

## Limites

- Le flashback et le replay ne reviennent pas en arrière sur la carte d'eau (15 secondes d'écart au plus en flashback).
- La voie des stands sèche avec le reste, sans bande.

Banc : `node tools/harness/sechage.js --out=dossier`.
