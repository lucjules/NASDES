# Retour de force du volant

**À valider sur un vrai volant.** Tout a été essayé avec un faux volant, qui tourne et répond comme une masse réelle, mais personne n'a encore tenu un vrai volant avec ce jeu.

## Pour le joueur

- Il faut Chrome ou Edge sur ordinateur, et un volant compatible : G29 (interrupteur sur PS3), G923 version PlayStation (mode PC), G27, G25, Driving Force GT, Driving Force Pro,
  Driving Force, MOMO, Speed Force Wireless. Pas encore : G920, G923 version Xbox, et les autres fabricants (leurs ordres sont différents).
- Réglages, Commandes, « Touches et essai en direct ». Avec un volant branché, sa partie est tout en haut. Appuyer sur « Connecter », choisir le volant dans la fenêtre du navigateur.
  L'accord est demandé une seule fois : aux visites suivantes, le volant revient tout seul.
- « Essayer », les mains hors du volant : il bouge un peu à droite, puis à gauche. S'il part à l'envers, le jeu corrige le sens tout seul.

| Réglage | Clé | Choix |
|---|---|---|
| Force du volant | `ffb` | coupée, 20 à 100 % (60 % au départ) |
| Secousses du volant | `ffbv` | coupées, faibles, normales, fortes : vibreurs, herbe, roues bloquées, chocs |
| Sens de la force | `ffbi` | normal ou inversé |

- Sans volant : rien à l'écran, aucune demande, et la course est la même au bit près. Avec un volant que le jeu ne connaît pas, une phrase le dit.

Sous Linux, le système interdit souvent d'écrire au volant. Créer `/etc/udev/rules.d/70-volant.rules`, puis rebrancher le volant (`c24f` : le numéro du G29, donné par `lsusb`) :

```
KERNEL=="hidraw*", ATTRS{idVendor}=="046d", ATTRS{idProduct}=="c24f", MODE="0660", TAG+="uaccess"
```

## Ce qu'on sent

- Le volant durcit avec le virage et la vitesse. L'effort culmine vers 75 % de braquage, puis retombe : − 17 % à la limite d'adhérence, − 40 % au-delà. C'est le signal que l'avant lâche.
- Freiner fort en tournant, bloquer les roues, rouler dans l'herbe ou sous la pluie : il s'allège.
- L'arrière part : il tire vers le contre-braquage. Direction faussée par un choc : il tire du même côté que la voiture.
- Vibreurs, herbe et gravier, roues bloquées, terre : il tremble, chacun à son rythme. Un choc ou un atterrissage : une secousse brève.
- Lâché, il revient au centre sans osciller. À l'arrêt, en l'air et en marche arrière : aucune force.

## Comment ça marche (`js/08b-volant.js`)

- L'API manette ne sait que vibrer. Le jeu parle donc au volant par WebHID, avec des ordres de 7 octets (rapport n° 0) :

| Ordre | Octets | Source |
|---|---|---|
| Force constante, x = 80 : aucune, dessous : à droite, dessus : à gauche | `11 08 x 80 00 00 00` | pilote Linux `hid-lg4ff.c` ; sens : WiiBrew |
| Couper la force | `13 00 00 00 00 00 00` | `hid-lg4ff.c` |
| Éteindre, puis rendre, le ressort propre au volant | `f5 …`, `14 …` | `hid-lg4ff.c` |

- `Volant.frame(dt)` est appelé une fois par image par `16-main.js`, course ou pas. `Volant.force` lit la voiture (`aLat`, `vl`, `sb`, `lockK`, `brk`, `pull`, `carPerf`) et ne la change jamais.
- Un seul ordre part à la fois ; s'il en arrive d'autres entre-temps, seul le dernier compte.
- La force monte en 0,8 s et se coupe d'un coup : pause, menu, replay, photo, retour en arrière, pilote automatique, abandon, page cachée ou fermée, volant débranché.
  Si la boucle du jeu s'arrête, un minuteur coupe la force en un quart de seconde.
- Si le joueur conduit au clavier avec le volant branché, le volant se tient seulement droit.

Sources : [hid-lg4ff.c](https://kunit.googlesource.com/linux/+/refs/heads/memeq/drivers/hid/hid-lg4ff.c), [numéros des volants](https://android.googlesource.com/kernel/common/+/4e2c7b297431/drivers/hid/hid-ids.h),
[volants compatibles entre eux](https://www.github.com/berarma/new-lg4ff), [sens de la force](https://wiibrew.org/wiki/Logitech_USB_steering_wheel), [WebHID](https://developer.chrome.com/docs/capabilities/hid).

## À faire avec un vrai volant

1. Connecter, « Essayer » : le jeu dit-il « bon sens » (ou corrige-t-il) ?
2. Un tour en GT : dur en virage, plus léger quand on braque trop, tremblement sur les vibreurs, aucun à-coup en ligne droite.
3. Autour du centre : un volant à engrenages avale les petites forces. S'il paraît mou, ajouter une force minimale dans `pousse`.
4. Pause, Alt+Tab, fermer l'onglet en plein virage : la force s'arrête tout de suite.
5. Sous Windows avec le logiciel du fabricant ouvert, puis fermé.

Vérifier : `node tools/harness/retour-force.js` (faux volant : `tools/harness/faux-volant.js`)

## Pièges

- `requestDevice` veut un vrai clic : un appui à la manette est refusé, le jeu le dit.
- Une commande de plus dans la direction : passer par `Input.padOut.fin`, la direction demandée par le volant, comparée à `Input.state.steer`.
- Un nouveau volant de la même famille : son numéro dans `MODELES`. Une autre famille : d'autres ordres, donc un autre `pousse`.
