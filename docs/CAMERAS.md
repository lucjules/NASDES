# Caméras de conduite

## Sept vues (`js/09-camera.js`)

Dans l'ordre de la touche Caméra : Poursuite proche, Poursuite loin, Embarquée (au-dessus du casque), Embarquée décalée, Cockpit, Capot, Nez.
TV et Hélico ne servent plus à conduire : elles restent dans la rediffusion. Une ancienne sauvegarde réglée sur l'une d'elles revient en Poursuite proche.

- Nez et Embarquées sont fixées à la caisse (`ChaseCam.fixe`) : elles penchent avec la voiture. La place est mesurée sur chaque carrosserie
  (`ChaseCam.avant`, `BCam.mount`) : rien à régler pour une nouvelle voiture.
- Embarquées : dans un arceau (sprint car), la caméra avance jusqu'à ce qu'aucune barre ne gêne (`BCam.mount`). Elles regardent 6° vers le bas, 9° en kart.
- Rétroviseur : `FX.vue` donne aux flammes et à la poussière la taille de cette petite image ; à refaire pour toute autre vue dans la vue.
- Regarder derrière : touche R maintenue, ou stick droit vers soi. Regarder sur les côtés : stick droit à gauche et à droite.

### Régler les vues (`js/15zzzn-vues.js`)

En pause : Réglages, Pilotage, « Régler les vues ». Champ, distance, hauteur, angle, secousses, de −5 à +5, pour chaque vue séparément.
La course en pause montre le résultat tout de suite. Gardé dans `Save.opt.views[numéro de la vue]` ; `null` : vue d'origine.

Vérifier : `node tools/harness/vues.js --disc=gp,kart`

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
