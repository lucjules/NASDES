# Le doigt et les menus

## Appuyer n'est pas glisser
Tous les menus écoutent `pointerdown`. Au doigt, faire défiler une liste commence aussi par un `pointerdown` : le bouton sous le doigt partait avant même que la liste bouge.

`js/08b-doigt.js` retient le doigt posé sur un menu et ne donne le `pointerdown` au bouton qu'au relâchement, si le doigt n'a pas bougé de plus de 12 pixels et si le navigateur n'a pas pris le geste pour faire défiler. Souris, clavier et manette ne changent pas.

- **Nouveau menu** : rien à faire, écouter `pointerdown` comme avant.
- **Commande qui se tient ou se tire** (pédale, curseur, dessin, élément à déplacer) : elle doit répondre tout de suite, donc l'ajouter à `TOUT_DE_SUITE`. Les commandes de course (`#touch`, `#hud`), les curseurs, les champs et les `canvas` y sont déjà.
- Un doigt qui arrête une liste encore lancée ne choisit rien.

## Pause au téléphone
Avec « Zones libres », la couche des zones passait devant la pause et prenait tous les appuis : on ne pouvait plus reprendre. Elle n'a plus de `z-index`, et `#touch` est caché pendant la pause.
Sur un écran bas (téléphone à l'horizontale), les boutons sont juste sous le titre, le plan de course en dessous : REPRENDRE est toujours visible sans défiler.

## Banc
`node tools/harness/doigt.js` : vrais touchers sur un écran de 844 × 390, avec les cinq directions tactiles.
