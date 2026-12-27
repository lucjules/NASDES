# Les épreuves sur invitation

Une lettre arrive pendant la saison : une grande course a lieu un dimanche sans course de carrière. Tu dis non, tu cours, ou tu prends le mini-championnat.
Un seul système, qui remplace les épreuves annexes et l'inscription à une série parallèle.

- Données et calendrier, sans écran : `js/13p-epreuves.js`
- Lettre, page « Invitations » (Saison), course et retour au QG : `js/15zzzn-epreuves.js`
- Banc : `node tools/harness/epreuves.js` (40 s en mode rapide) ; une seule épreuve : `--ids=glaces` ou `--ids=glaces:1` (deuxième voiture prêtée)

## Les règles

- Réglage par carrière, page Saison puis Invitations : aucune, deux (par défaut) ou quatre par saison. Au plus : il faut des dimanches libres et des épreuves de saison.
- L'épreuve a lieu une semaine avant la course suivante. Jamais avant la première course, jamais juste avant la finale, jamais quand les courses se suivent d'une semaine à l'autre.
- La lettre arrive deux jours après la course d'avant. Sans réponse, elle est perdue, sans conséquence. Y renoncer le jour même ne coûte rien non plus.
- Trois réponses : non merci, juste cette course, ou le mini-championnat de trois manches quand il existe (`days` : le même week-end ; `weeks` : trois dimanches de suite).
- Voiture prêtée, choix de la catégorie s'il y en a plusieurs, durée de 10, 20 ou 30 minutes. Essai compris : trois tours libres avant de partir.
- Aucun point de championnat, aucune trace sur la voiture de carrière : `Game.qm = { id: 'inv' }` court avec des réglages provisoires, comme l'Élimination.
- À gagner : de l'argent (une victoire vaut environ un sixième d'une saison), une coupe dans la vitrine jusqu'à la troisième place, un casque ou une livrée pour une victoire, et un contact : finir dans les cinq premiers fait venir une offre de cette catégorie en fin de saison.
- Le jour et la nuit défilent en accéléré dans les épreuves à relais (`endu.hours`).

## Les épreuves

| Épreuve | Véhicule | Sa règle | Mini-championnat |
|---|---|---|---|
| Les 24 Heures des Peupliers | Hypercar ou GT | trois pilotes, quatre relais, trois classes, vingt-quatre heures en accéléré | La Coupe d'endurance (trois dimanches) |
| Le Trophée des Glaces | kart ou rallycross | lac gelé, projecteurs, pneus à clous | Les trois lacs (même week-end) |
| La Nuit de la Terre | sprint car | manche courte, repêchage, finale | Les trois soirs (même week-end) |

## Ajouter une épreuve

1. Une ligne dans `EPREUVES` (`js/13p-epreuves.js`). Tous les champs sont décrits juste au-dessus du tableau. Le minimum : `id`, `name`, `when`, `txt`, `rule`, `col`, `ico`, `cats`, `tracks`, `skies`, `lv`, `mo`, `field`, `cup`.
2. Les textes en anglais, dans le bloc `I18N.en` au bas de `js/15zzzn-epreuves.js` (le banc signale ceux qui manquent).
3. Un dessin de plus dans `EV_ICO` si aucun ne convient.
4. Un casque (`gift: { k: 'helm' }`) : un nom dans `CUSTOM.HPAT`, `kit_ep_<id>` au même rang dans `CUSTOM.NEED.hpat`, la borne de `CUSTOM.FIELDS.hpat` (`js/15q-custom.js`) et le dessin dans `helmTone` (`js/05d-livery.js`). Une livrée (`k: 'liv'`) : une ligne dans `LIVERY.PATTERNS` avec `need: 'kit_ep_<id>'` et son dessin dans `bodyColorFn`.
5. Une vraie règle à part : un nouveau `kind`. `'heats'` (manches) sert d'exemple : `Epreuves.heat` décide de la suite, `Game.invSettle` range le résultat, `Game.invLaps` donne la longueur.
6. `node tools/harness/epreuves.js --ids=<id>`.

`kart: 1` envoie l'invitation d'abord à un pilote de kart. Un circuit qui n'existe que pour une épreuve n'entre ni dans `TRACK_ORDER` ni dans les listes des catégories (sinon il lui faudrait un classement mondial) : voir l'Étang des Sapins, `js/05h-tracks3.js`.
