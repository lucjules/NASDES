# Nature et piste (refonte F1 25, lot 12)

## En place

- **Arbres** (`js/05pa-arbres.js`) : dix espèces en vrai volume près de la caméra (`LV.R` mètres selon le niveau : 120 m en Hyper Max). Plus loin, une image du même arbre prise sous 8 angles, donc l'arbre ne pivote plus. Tout arbre du jeu passe par `Arbres.add` : bord de piste (sapins, cyprès, palmiers, peupliers, broussailles), paysage, villages. `flush` les pose à la fin de `buildWorld`, `step(caméra)` avant chaque rendu. `garde(x, z, r)` réserve la place d'un objet.
- **Herbe** : vert naturel dans le shader (`04d-look.js`), seulement sur ce qui est à plat (un siège vert n'est pas de l'herbe) ; brins trois fois plus petits (`15zc-decor.js`).
- **Asphalte** : gris neutre (avant : bleu nuit). Joints, reprises, fissures, stries de gomme et traces de freinage dans `TrackState` (`15zn-matieres.js`) ; rien de cela sur la terre d'un rallycross (canal alpha de `tState`).
- **Repères** : `Decors.jalons` (`05pb-decors.js`) partage chaque ligne droite de 140 m et plus : postes de commissaires numérotés dans l'ordre du tour, groupes d'oriflammes, tours de télévision avec leur cadreur, bornes à bout rouge sur les routes de campagne.
- **Panneaux lumineux des postes** : `Decors.feux`, à chaque pas du jeu. Éteints quand tout va bien, jaune clignotant avant un accident et sous voiture de sécurité, rouge à l'arrêt de la course, vert après l'accident et dix secondes au départ.
- **Nuit** (`06b-night.js`, `eclaire`) : la lumière des projecteurs et des phares multiplie la couleur du sol. Avant, un jaune ajouté par-dessus changeait la piste en sable et les vibreurs rouges en orange. Aux niveaux bas (image sur 8 bits), une lumière presque blanche est ajoutée.
- **Brume** (Forêt des Brumes) : elle prend la lumière de l'heure. Avant, des murs blancs en pleine nuit.

## Mesures (Hyper Max, 27 décembre 2026, sans carte graphique, avant → après)

| Circuit | Triangles (médiane, milliers) | Temps par image |
| --- | --- | --- |
| Pré-Fleuri (stock-car) | 1 368 → 1 373 | 1 292 → 1 407 ms |
| Forêt des Brumes (GT) | 1 648 → 1 432 | 1 693 → 1 770 ms |
| Sarthe (GT) | 1 699 → 1 788 | 1 751 → 1 827 ms |
| Kart 2 | 1 362 → 1 411 | 1 356 → 1 515 ms |

En Haut (4) et en Hyper (6), il y a 1 à 20 % de triangles en moins qu'avant sur les cinq circuits mesurés. Placer les arbres autour de la caméra prend 0,3 ms au plus.

## Pièges

- `inNear` (JavaScript) et le shader de `farMat` doivent garder la même formule, sinon un arbre disparaît ou se voit deux fois.
- Une couleur d'asphalte écrite ailleurs que dans `def.asph` ou 04-world.js fait des bandes bleues (04c-scenery.js, `rub`).
- Le ruban de `TrackState` ne peut qu'assombrir la piste.
- Une surface `MeshBasicMaterial` claire posée dans le décor brille la nuit : lui donner la couleur du brouillard (`onBeforeRender`) ou un matériau éclairé.
- Une photo prise après avoir déplacé seulement le joueur montre l'air chaud des autres voitures là où elles sont vraiment : une ligne blanche tordue n'est alors pas un défaut.

## Contrôle

`node tools/harness/image.js` : dans neuf décors, aucun arbre sur la piste, aucun qui tourne, aucun affiché deux fois.
