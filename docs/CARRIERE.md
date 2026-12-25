# Une carrière moins répétitive

Demande du 23 décembre 2026 : la carrière est « bien » mais « répétitive », avec environ 75 % de pilotage et 25 % de gestion. Pas
d'objectifs pendant la course, pas de permis en plus.

## Ce qui se répétait

- Dans les petites disciplines (terre, short track, monoplace régionale), 4 à 6 circuits pour 8 à 10 manches, parfois trois fois de suite
  le même, toujours avec la même course.
- Entre deux courses, la page Week-end mêlait la préparation, le réseau social et les rumeurs.
- Études, pièces, préparation physique, sponsor : tout était à lancer à la main.
- Un message après chaque victoire, chaque abandon, chaque mauvais résultat et chaque compétence gagnée.

## Un calendrier varié

Environ quatre manches sur dix sont des **week-ends à part** (`RDV`, dans `js/13e-catcareer.js`). Leur nom est sur l'écran principal de la
carrière, dans le calendrier et dans la page Week-end, avec ce qui change au volant.

| Week-end | Ce qui change | Séries |
|---|---|---|
| Nocturne | course sous les projecteurs, piste froide | presque toutes |
| Grande classique | 60 % de tours en plus, primes plus grosses ; en endurance, points ×1,5 | presque toutes, une par saison |
| Course éclair | 40 % de tours en moins, mêmes primes | karting, terre, short track, monoplace régionale |
| Grille inversée | les 8 premiers des séances partent dans l'ordre inverse | terre et short track |
| Pluie annoncée | averse presque sûre (jamais sur ovale) | séries qui courent sous la pluie |
| Canicule | piste brûlante, usure +25 % | toutes, sauf sur la glace |
| Départ à l'aube | air à 9 °C, piste froide | GT, endurance, karting |

- Jamais la finale, ni la toute première course, ni deux fois de suite le même.
- Quand la saison revient sur un circuit, la course y est différente.
- Jamais deux manches de suite sur le même circuit ; on revient d'abord sur celui vu il y a le plus longtemps.
- Une saison déjà commencée garde son calendrier. Le nouveau arrive à la saison suivante (`calV`).

## Une gestion allégée

- Page Voiture, carte **Gestion** : « L'écurie s'en occupe » (au départ) ou « Je décide de tout ». L'écurie lance les études, choisit les
  pièces, la préparation physique, et le sponsor si tu n'en as pas signé avant la première course (`Career4.manage`).
- Elle ne touche jamais à ton argent. Elle améliore la voiture avec ses propres points, selon la priorité que tu donnes (page Voiture) : voir `docs/ARGENT.md`.
- Un pilote-patron gère toujours lui-même son écurie.
- La page Week-end ne garde que la course. Le réseau social et les rumeurs restent dans leurs pages.
- Les messages qui répétaient l'écran d'arrivée sont retirés. Une simple nouvelle ne compte plus comme « non lue ».

Banc : `node tools/harness/calendrier.js`.

## Le journal

Après chaque manche, la Gazette du paddock raconte la course (`js/15zzzf-journal.js`). À la fin de la saison, une édition spéciale fait le bilan.

- L'article part de ce qui s'est vraiment passé : grille et arrivée, dépassement au dernier tour, écart sur la ligne, accident, panne, pluie,
  neutralisations, duel avec le rival et le coéquipier, championnat, prochain rendez-vous.
- Il garde au plus trois faits, les plus marquants. Le titre dépend du genre de course ; deux courses du même genre n'ont pas le même titre de suite.
- Où le lire : page **Journal** de la carrière (messages et réseau y sont aussi). Le dernier titre s'affiche sur l'écran principal et sur
  l'écran d'arrivée. Aucune fenêtre ne s'ouvre toute seule.
- Une course simulée a aussi son article, plus simple. Les courses sprint n'en ont pas.
- Seuls les faits sont sauvegardés (`career.jr`, 40 courses et 30 bilans au plus) : le texte suit la langue choisie.

Banc : `node tools/harness/journal.js`.
