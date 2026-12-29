# Les épreuves sur invitation

Une lettre arrive pendant la saison : une grande course a lieu un dimanche sans course de carrière. Tu dis non, tu cours, ou tu prends le mini-championnat.
Un seul système, qui remplace les épreuves annexes et l'inscription à une série parallèle.

- Données et calendrier, sans écran : `js/13p-epreuves.js`
- Lettre, page « Invitations » (Saison), course et retour au QG : `js/15zzzn-epreuves.js`
- Ambiance autour de la piste (ballons, fanfare, foule au complet…) : `js/15zzzr-ambiances.js`, un morceau par nom du champ `deco`
- Banc : `node tools/harness/epreuves.js` (40 s en mode rapide), avec la preuve que la carrière est intacte : la même saison courue deux fois, sans puis avec l'épreuve (`--ids=temoin`) ; une seule épreuve : `--ids=glaces` ou `--ids=glaces:1` (deuxième voiture prêtée)

## Les règles

- Réglage par carrière, page Saison puis Invitations : aucune, deux (par défaut) ou quatre par saison. Au plus : il faut des dimanches libres et des épreuves de saison.
- L'épreuve a lieu une semaine avant la course suivante. Jamais avant la première course, jamais juste avant la finale, jamais quand les courses se suivent d'une semaine à l'autre.
- La lettre arrive deux jours après la course d'avant. Sans réponse, elle est perdue, sans conséquence. Y renoncer le jour même ne coûte rien non plus.
- Trois réponses : non merci, juste cette course, ou le mini-championnat de trois manches quand il existe (`days` : le même week-end ; `weeks` : trois dimanches de suite).
- Voiture prêtée, choix de la catégorie s'il y en a plusieurs, durée de 10, 20 ou 30 minutes. Essai compris : trois tours libres avant de partir.
- Aucun point de championnat, aucune trace sur la voiture de carrière : `Game.qm = { id: 'inv' }` court avec des réglages provisoires, comme l'Élimination.
- À gagner : de l'argent (une victoire vaut environ un sixième d'une saison ; il a sa ligne dans « Mon compte »), une coupe dans la vitrine jusqu'à la troisième place, un casque ou une livrée pour une victoire, et un contact : finir dans les cinq premiers fait venir une offre de cette catégorie en fin de saison.
- Le jour et la nuit défilent en accéléré dans les épreuves à relais (`endu.hours`).

## Les épreuves

| Épreuve | Véhicule | Sa règle | Mini-championnat |
|---|---|---|---|
| Les 24 Heures des Peupliers | Hypercar ou GT | trois pilotes, quatre relais, trois classes, vingt-quatre heures en accéléré | La Coupe d'endurance (trois dimanches) |
| Le Trophée des Glaces | kart ou rallycross | lac gelé, projecteurs, pneus à clous | Les trois lacs (même week-end) |
| La Nuit de la Terre | sprint car | manche courte, repêchage, finale | Les trois soirs (même week-end) |
| Les 500 du Grand Ovale | monoplace d'ovale | 30 voitures en dix rangs de trois, départ lancé ; lâcher de ballons | non |
| Les 6 Heures des Tondeuses | tondeuse | trois relais à deux pilotes, de 14 h au coucher du soleil ; fanfare au bord de la piste | non |
| La Montée du Belvédère | au choix : sept catégories | seul contre la montre, deux montées, la meilleure compte ; arrivée au sommet, trois temps de passage | non |
| Le Duel des As | huit Legends identiques | poursuite à deux, chacun d'un côté du stade ; quart, demi, finale contre sept as inventés | non |
| La Ronde des Anciennes | Grand Prix, stock-car ou hypercar des années 70 | ni radio ni place à l'écran, un panneau du stand à chaque passage ; image passée et grain du film, départ au drapeau, bottes de paille, mécanos en blouse | Les trois rondes (trois dimanches) |
| Le Tour des Géants | poids lourd | de nuit, dans les rues : fumée de couleur, fumigènes, gradins dans les virages ; chaque virage passé en fumée rapporte (prix du public, dix au plus) | Les trois circuits (trois dimanches) |
| Le Derby d'Hiver | épave décorée | vingt épaves dans l'arène de la Ferraille sous la neige (`derbyneige`), boue, trois minutes, le dernier qui roule gagne | non |
| La Nuit des Deux Étages (en plus du plan, avec le kart en salle) | kart d'endurance | deux heures en accéléré, trois pilotes, quatre relais, dans des salles à étages | Les trois salles de nuit (même week-end) |

## Ajouter une épreuve

1. Une ligne dans `EPREUVES` (`js/13p-epreuves.js`). Tous les champs sont décrits juste au-dessus du tableau. Le minimum : `id`, `name`, `when`, `txt`, `rule`, `col`, `ico`, `cats`, `tracks`, `skies`, `lv`, `mo`, `field`, `cup`.
2. Les textes en anglais, dans le bloc `I18N.en` au bas de `js/15zzzn-epreuves.js` (le banc signale ceux qui manquent).
3. Un dessin de plus dans `EV_ICO` si aucun ne convient.
4. Un casque (`gift: { k: 'helm' }`) : un nom dans `CUSTOM.HPAT`, `kit_ep_<id>` au même rang dans `CUSTOM.NEED.hpat`, la borne de `CUSTOM.FIELDS.hpat` (`js/15q-custom.js`) et le dessin dans `helmTone` (`js/05d-livery.js`). Une livrée (`k: 'liv'`) : une ligne dans `LIVERY.PATTERNS` avec `need: 'kit_ep_<id>'` et son dessin dans `bodyColorFn`.
5. Une vraie règle à part : un nouveau `kind`. `'heats'` (manches), `'climb'` (course de côte) et `'duels'` (poursuite) servent d'exemples : `EV_RUNS` ou `EV_DUELS` décrit les parties, `Game.invStart` prépare, `Game.invTick` suit, `Game.invStep` range le résultat, `Game.invLaps` donne la longueur.
6. `node tools/harness/epreuves.js --ids=<id>`.

`kart: 1` envoie l'invitation d'abord à un pilote de kart. Un circuit qui n'existe que pour une épreuve n'entre ni dans `TRACK_ORDER` ni dans les listes des catégories (sinon il lui faudrait un classement mondial) : voir l'Étang des Sapins, `js/05h-tracks3.js`.

## Ce qui reste

Les dix épreuves du plan sont faites, chacune avec sa règle et son ambiance. Le banc les court toutes du début à la fin, et `--ids=temoin:as+derby+belvedere+…` prouve pour chacune que la carrière est intacte au retour.

- Jamais essayé : écouter la fanfare et la foule (les machines de travail n'ont pas de son), un vrai téléphone.

Calendrier : une saison va de mars à octobre ; `mo` doit donc contenir au moins un mois entre 2 et 9. Un pilote de kart reçoit d'abord les Tondeuses, les Glaces et les Deux Étages (`kart: 1`) ; « quatre par saison » en donne quatre, trois au pire en première saison de kart. Le banc le vérifie.

Pièges :
- `sanQCfg` refuse un circuit absent de `TRACK_ORDER`, d'où `Game.qm.trk`.
- Dans un banc, `c.rules.rules = 'custom'` et `c.rules.pitmode = 0` pour que le pilote automatique fasse ses relais.
- La place se lit avec `finishPos` (pénalités comprises), pas `rank`. En course de côte et en duel, c'est `Game.invStep` qui la calcule.
- Une ambiance ne touche jamais à la course : ni obstacle, ni hasard à graine. Elle est retirée au départ suivant et au retour au QG ; tout ce qu'elle ajoute hors de son groupe (sur les voitures, dans la page) se retire dans son `stop()`.
- Le public d'une ambiance se place derrière la barrière avec `derriere(s, côté, distance)` : sur les circuits à grands dégagements, il est loin ; choisir un circuit aux murs proches si le public compte.
