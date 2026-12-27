# Décors : ce que promet le nom du circuit doit se voir

Demande du 26 décembre 2026 (points 15 à 22 de la sixième recherche, [CONCEPTION.md](CONCEPTION.md)). Code : `js/05pb-decors.js`.

## Ce qui a changé

| Avant | Maintenant |
|---|---|
| La Rivière sans rivière | cours d'eau, ponts, péniches, voiliers, moulin à eau, belvédère |
| Les Remparts sans remparts | murailles, deux portes au-dessus de la piste, vieille ville, citadelle |
| Les Dunes sans dunes | dunes de sable dans le relief, mer, phare, cabines, ganivelles |
| Cyprès : des sapins | cyprès, vignes, village perché |
| Parc Royal sans château | château au bout d'une perspective dégagée, bassin, ifs |
| Trois-Croix, Pré-Fleuri, Saules, Forêt des Brumes | trois croix de pierre, fleurs, saules, nappes de brume |
| Ville de nuit, Halles, Docks, Port-Azur : milieu vide | pâtés de maisons, entrepôts, conteneurs, cuves, maisons à flanc de colline |
| Karting des Docks posé sur l'herbe | sol de béton, sans arbres |
| Aucun repère de freinage | panneaux 200, 150, 100 et 50 m (circuits routiers, de campagne, de rue) |
| Gomme : deux dalles gris foncé, sur la terre et le béton clair aussi | l'asphalte du circuit assombri, qui monte et s'efface sur 42 m ; rien sur la terre, ni gomme ni ligne blanche |
| Mât noir de 18 m tous les 80 m, sans lampe le jour | pylônes (ovales, arènes), lampadaires (rues), tours mobiles la nuit seulement ailleurs |
| Ville de nuit sombre | lampadaire tous les 40 m : lumière moyenne de la route de 59 à 75 sur 255 (8 points du tour) |
| Même public partout | dix tenues selon le lieu (couleurs, casquette, chapeau, bonnet, part d'enfants), silhouettes arrondies |
| Tribunes vides en « Bas » | public peint sur une frise : un seul objet, deux triangles pour cinq personnes |
| Même portique, même tribune principale sur les circuits routiers | quatre portiques et trois tribunes, tirés du nom du circuit |
| Feux de départ flottants (Parc Royal) ou devant le nom (Mirage) | posés à la hauteur de la piste : un groupe monte maintenant d'un bloc (`liftWorld`) |

Cinq épreuves mentaient sur leur circuit (un ovale « bord de mer » sans mer…). Leur nom et leur note ont changé, pas leur identifiant :
Windy Plains 300, Cold Morning 200, Heatwave 500, Midnight Roval, Stormwind Roval.

## Ajouter un décor

1. Une entrée dans `FICHE` (`js/05pb-decors.js`), à l'identifiant du circuit : `lieu(k)` pose les objets avant les villages, `apres(k)` après les routes.
2. `buttes` : collines [x, z, rayon plat, rayon, hauteur] ajoutées au relief.
3. `vue` : rectangles [x0, z0, x1, z1] où aucun arbre ne pousse. Ils doivent aller **jusqu'au bord de la piste**, sinon le décor reste caché.
4. `k.claim(x, z, rayon, code)` réserve la place ; `k.libre(x, z, marge)` dit si elle est libre.
5. Regarder : `node tools/audit/decor.js --tracks=riviere --vues=plan,ciel,0.3,s14_0.5D --out=/tmp/d`. Le plan donne les numéros de segments et les coordonnées. `--sky=night` pour la nuit, `public` et `depart` pour ces deux vues.

Une épreuve nouvelle : relire son nom et sa note en face des images du circuit.

## Contrôles

- `node tools/harness/route.js` : rien ne couvre la route, 79 circuits.
- `node tools/harness/chevauchements.js --skip=A --tracks=…` : deux faces au même endroit scintillent. Deux cylindres de même sommet suffisent.
- `node tools/audit/tribunes.js --quality=4 --tracks=…`.

Déjà là avant ce lot : une face sous le sol à rx5 (2,6 m²) et 14 points de gomme cachés d'un centimètre à kart5.

## Coût

Triangles à l'image en Haut, moyenne de sept points du tour, avant puis après (en milliers) : Vallon 339 → 340, Rivière 392 → 400, Remparts 335 → 362,
Dunes 415 → 402, Ville 209 → 255, Port-Azur 236 → 306, Docks 205 → 339. Ces trois derniers partaient de très bas et restent sous les autres.
Cyprès : environ 10 % de plus, vignes allégées en conséquence. Mesuré en rendu logiciel : pas d'essai sur une vraie carte graphique ni sur un téléphone.
