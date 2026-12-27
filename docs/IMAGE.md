# Image : défauts vus en course (lot 1 de la refonte, 27 décembre 2026)

| Ce qu'on voyait | Cause | Correction |
|---|---|---|
| Plaque et écrou en métal qui sortent des roues | En Hyper Max, `CarDetail` posait un faux disque et un écrou devant la jante, 4 à 6 cm dehors | Plus de faux disque ni d'écrou : la vraie jante se voit, avec un étrier peint derrière les branches |
| Lueur des freins devant la jante | Posée à la face de la roue | Posée au disque (`WHEEL_LOG.gx`) |
| Autocollants qui brillent la nuit | Matériau sans lumière (`MeshBasicMaterial`) | `decalSkin` (05-car.js) : éclairé comme la peinture |
| Maisons sans toit vues d'en haut | Triangles du toit tournés vers l'intérieur | Toit retourné et fermé dessous |
| Herbe sur la route dans l'éditeur | Le sol n'était troué que pour les décors à `terrain` | Tout circuit qui descend prend le relief (15ze-editor2.js) |
| Bosses sur le goudron dans l'éditeur | Données au goudron comme à la terre | Bosses sur la terre seulement |
| Drap noir au-dessus de la tribune | Dessous du toit presque noir, grandes vagues | Tôle claire, vagues deux fois plus basses |

## Règles

- Un autocollant ou un numéro sur une voiture passe par `decalSkin`, jamais par `MeshBasicMaterial`. Sa géométrie a besoin de normales.
- Une pièce ajoutée à une roue reste entre `gx` et la face de la jante.

Banc : `node tools/harness/image.js` (30 s).
Images : `node tools/audit/planche.js`, vues `roue` et `roueav`, options `--hm=1` (Hyper Max) et `--nuit=1`.
