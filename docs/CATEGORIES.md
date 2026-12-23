# Réalisme par catégorie (lot 2 de la refonte)

Les règlements, les week-ends et les voitures avaient déjà été vérifiés (`docs/refonte/R14.md`). Ce lot corrige ce qui restait commun
à toutes les catégories alors que les vraies séries diffèrent. La conduite ne change pas, sauf l'effet du choix de gomme là où il disparaît.

| Sujet | Avant | Maintenant |
|---|---|---|
| Gommes | Tendres, moyennes et dures partout, même en karting et en tondeuse. La Formule régionale annonçait « une seule gomme » mais en proposait trois | Choix en Grand Prix, Hypercars et Monoplaces à l'américaine. Ailleurs : slicks (l'ancienne « moyenne ») ou pluie |
| Pluie | Averse possible sur ovale et sur terre | Jamais dans les séries américaines sur ces circuits, en carrière comme avec « Variable ». Le réglage « Pluie » de la course rapide reste possible |
| Radio | Ingénieur et observateur partout | Aucune en karting, derby, tondeuses, camions monstres. Direction de course seulement en sprint cars et midgets. La page Radio de l'écran multifonction disparaît dans ces séries |
| Secteurs | S1, S2, S3 partout sauf derby et drift | Cachés aussi sur les petits ovales, la terre, les tondeuses et les camions monstres |
| Classement en course | Colonne des gommes partout | Seulement si la série s'arrête aux stands, ou s'il y a deux types de pneus en piste |
| Usure des pneus | Toujours affichée | En derby, tondeuses et camions monstres : seulement au-dessus de 45 % |
| Aide au clavier | « E stands » partout | « E réparer » dans les séries sans arrêt prévu |
| Départ au drapeau | Le message parlait de feux | Il parle du drapeau |
| Noms des épreuves (carrière) | Le même nom pour toutes : « Grand Circuit Endurance » en Grand Prix, « Grand Prix du Saut-de-Mouton » en stock-car | Grand Prix, E-Prix, 6 Heures, Trophée GT, Coupe ou Drift du lieu ; « Saut-de-Mouton 250 » en stock-car |
| Circuit par défaut | Derby sur un circuit en 8, camions monstres sur un grand ovale, drift sur un circuit de vitesse | Arène de la Ferraille, Stade des Titans, Arène du Môle |

## Où c'est dans le code

- `Tyres` et `TYRE_CHOICE` : `js/04b-phys.js`.
- `RADIO_NONE`, `RADIO_ONEWAY`, `NO_SECTORS`, `NO_STOPS`, `dryOnly` : `js/05c-bodies.js`.
- `EVENT_PLACE`, `EVENT_FORM`, `eventVenue` : `js/13e-catcareer.js`. Une nouvelle manche routière doit y recevoir son lieu.
- Circuit par défaut : fin de `js/05r-circuits7.js`.

Banc : `node tools/harness/categories.js`.

## Écarts gardés

- Les monoplaces à l'américaine gardent trois gommes sur ovale ; la vraie série n'y a souvent qu'une gomme.
- La vraie série de stock-cars roule parfois sur piste humide sur les petits ovales ; le jeu y reste au sec.
- La durée de base d'un arrêt est la même partout ; le ravitaillement et les relais l'allongent déjà selon la série.
