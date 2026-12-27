# Caméras de conduite

## Sous un plafond (`js/09c-plafonds.js`)

- Avant : en Poursuite haute, la caméra entrait dans la roche des tunnels, dans le tablier du pont et dans les portiques.
- La hauteur libre au-dessus de la route est mesurée une fois par circuit, tous les mètres, sur les vrais triangles du décor
  (environ 0,2 s, pendant le chargement). Un nouveau décor n'a rien à déclarer.
- La caméra descend en douceur avant l'obstacle (4 cm par mètre), se rapproche de la voiture, puis remonte.
- Rediffusion : dans un tunnel ou une salle, l'hélicoptère ne verrait que le toit ; la vue passe derrière la voiture.

| Fonction | Ce qu'elle dit |
|---|---|
| `Plafonds.at(s)` | hauteur permise à la caméra au-dessus de la route (99 : rien au-dessus) |
| `Plafonds.couvert(s)` | la voiture est sous un toit d'au moins 60 m de long |
| `Plafonds.borne(point, voiture)` | ramène une caméra sous le plafond et entre les murs |

### Une salle fermée (kart en salle)

Sur un objet du décor (le toit, par exemple) : `mesh.userData.salle = { x, z, a, hw, hl, y }`. Centre de la salle, angle du grand côté
(comme le cap d'une voiture), demi-largeur, demi-longueur, hauteur absolue du plafond. Toutes les caméras restent alors entre les murs,
et les caméras télé s'accrochent sous le toit. Un objet que la caméra peut traverser (fumée, guirlande) : `userData.ceilOff = true`.

Limite : un pilier isolé entre la voiture et la caméra n'est pas évité.

Vérifier : `node tools/harness/plafonds.js --circuits=viaduc,pont`
