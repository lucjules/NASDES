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

## Les jours

Logique : `js/13o-temps.js` ; écran : `js/15zzzm-jours.js`. Entre deux courses, la page « Course » montre une bande de jours et le bouton AVANCER.
Un appui fait défiler les jours, un autre les arrête. Ils s'arrêtent seuls quand quelque chose arrive : pièce montée ou décevante, offres de
sponsors, conférence de presse, journée libre (sponsor, atelier ou fans : le joueur choisit, ou avance sans choisir), jour de course.

- La saison commence le 5 mars, la première course est le 15 ; ensuite une à quatre semaines entre deux courses, selon leur nombre.
- La sauvegarde ne garde que `c.t = { s, d, a }` : saison, jour, manche dont la journée libre est passée.
- Une course simulée ou lancée par un banc fait passer les jours qui restent (`Temps.toRace`).
- Une carrière d'avant : au lendemain de sa dernière course, ou au week-end de course s'il est commencé.
- Le jour de la course, une seule page : le week-end, les réglages, la stratégie, et ce qui se joue. L'ancienne page « Préparer » a disparu
  (393 mots avant, 229 maintenant sur la même sauvegarde ; 7,3 écrans de haut au téléphone, 3,5 maintenant).

## Les épreuves sur invitation

Un dimanche sans course peut accueillir une grande épreuve, sans rien changer au championnat : voir `docs/EPREUVES.md`.

## La voiture

Logique : `js/13i-dev.js` ; écran : `js/15zzyc-developpement.js`. Une seule page (Voiture → Améliorer) remplace le garage, la recherche et
l'arbre technique ; une seule monnaie : points de développement sous contrat, euros pour un patron. Quatre rayons (moteur, tenue de route, châssis,
fiabilité et stands). Chaque pièce dit ce qu'elle change sur la piste, son prix et sa durée ; elle se paie à la commande et arrive à sa date.

- Pièces en même temps : deux en karting et sur terre, trois sur les ovales, en GT et en monoplace, quatre en Grand Prix.
- Une pièce de département peut décevoir : elle reste à l'atelier environ un tiers du temps, sans repayer.
- Arrêter une pièce rend la part du travail qui reste à faire.
- Repère : 20 à 25 pièces montées par saison de douze courses ; la première arrive avant la première course.
- Banc : `node tools/harness/developpement.js`.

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

## Patron d'écurie

Un patron a deux pilotes et choisit, avant chaque week-end, lequel il conduit (accueil de la carrière, ou Écurie et argent). Une fois la première séance courue, c'est fixé jusqu'à l'épreuve suivante.

- Au départ, l'un des deux est ton propre pilote : pas de salaire, pas de contrat. Tu peux le remplacer, puis le faire revenir.
- Fin de saison : l'écurie est jugée sur le mieux classé de ses deux pilotes.
- Une pièce se fabrique pour les deux voitures, ou pour une seule : 40 % de points en moins, une manche plus tôt, 35 % moins cher, mais l'autre pilote perd du moral. On peut ensuite la fabriquer pour lui. Les ateliers à un seul projet (kart, terre, drift) font toujours les deux.

Dans le code, le joueur reste la voiture 0. Changer de pilote échange **tout** entre 0 et le coéquipier (`Patron.swap`, `js/13m-patron.js`) : points, contrat, moral, pièces, pénalités, duels. Toute nouvelle donnée rattachée à un pilote ou à une voiture doit être ajoutée dans `swap`.
`c.rd` : pièces de la voiture conduite ; `c.boss.rd2` : pièces de l'autre. Projets : `w` (0 les deux, 1 la tienne, 2 l'autre), `cp` (copie).

### Les trois services

Technique, Pilotes et Commercial ont chacun leur page (Écurie et argent). Chacun se confie à l'équipe ou se reprend en main, à tout moment (`c.boss.auto`, `Patron.manage`).

- L'équipe est prudente : elle garde de quoi courir trois courses, et prévient par message. Elle n'engage jamais quelqu'un à la place du pilote que tu conduis.
- Nouvelle carrière : Technique et Commercial sont confiés, Pilotes non. Ancienne carrière : tu gardes la main partout.
- **Cote auprès des fans** (0 à 100) : les résultats des deux voitures la font bouger à chaque course. Cinq distinctions par saison donnent un coup de pouce. Elle ouvre les gros sponsors (10, 40), les places de partenaires (25, 60) et facilite le recrutement (80). Réglages : `PATRON_FAN`, `PATRON_DIS`.
- **Responsable commercial** : +6 % sur les sponsors et partenaires par niveau, et des fans plus vite.

### Créer son écurie

Toute nouvelle carrière commence en karting, à la tête de sa propre écurie (`js/15zzzo-creation.js`, essai : `creation.js`). Huit étapes, avec
l'atelier et le kart derrière l'écran ; le bouton CONTINUER suffit partout, tout a déjà une bonne valeur.

1. **Toi** : visage, corps, casque et combinaison, âge au départ (10 à 20 ans). Rangé dans `career.driver.look` (`js/13q-toi.js`).
2. **Ton passé** : enfant de mécano (pièces 10 % moins chères), champion du club (plus de fans), aidé par un commerçant (plus d'argent).
   **Et au volant ?** : « Je débute », « J'ai déjà joué », « Je gère tout » règlent le niveau des adversaires et posent les aides dans les Réglages
   (`CFG.career.levels`, `Game.ncAids`) ; « Mes réglages » ne touche à rien. Un nouveau joueur part sur « J'ai déjà joué » ; s'il a déjà une carrière ou
   a changé ses aides, sur « Mes réglages ». L'essai du châssis se fait avec les aides choisies.
3. **Ton écurie** : nom, sigle de trois lettres, blason (forme, fond, symbole).
4. **Tes couleurs** : le kart, l'atelier et les tenues suivent aussitôt.
5. **Ton moteur** et 6. **Ton châssis** : voir plus bas. Le châssis s'essaie en piste, trois tours, et les temps se comparent.
7. **Ton premier partenaire** : trois offres, de la prudente à l'ambitieuse. Son logo va sur la voiture.
8. **La présentation** : la bâche tombe devant tes parents et Sam, ton mécano. Difficulté et règles sont repliées ici.

La carrière n'est créée qu'à la dernière étape : revenir en arrière ne perd rien. L'écurie monte ensuite avec son pilote : à l'intersaison, jusqu'à
quatre sports sont proposés, toujours à un prix payable, et une avance du sponsor garantit de quoi courir (`Patron.ways`, `Patron.enter`). Le pilote
peut aussi signer ailleurs. Les carrières d'avant continuent telles quelles, dans leur sport.

**L'histoire du karting suit** : `st.own` (posé par `Recit.sync`) dit que le joueur court dans sa propre écurie ; les cartes de `15zp-histoire-acte1.js` ont
alors un autre texte (la camionnette, Sam qui monte ton moteur, pas de deuxième « premier sponsor »). `{age}` et `{nr}` donnent l'âge et le nombre de manches réels.

**Montrer le joueur dans une scène** : `Perso.make(Toi.of(career, { coiffe, tenue }))` donne son visage, son âge du moment et sa combinaison. Une
carrière d'avant reçoit un visage tiré de sa graine. `Toi.mere`, `Toi.pere` et `Toi.sam` donnent ses proches. `Blason.svg` et `Blason.draw` dessinent le blason.

### Moteur et châssis

`js/13p-moteurs.js`, page Voiture → Moteur et châssis. Une écurie choisit deux choses, différentes selon le sport :

| Sport | Premier choix | Deuxième choix |
|---|---|---|
| Karting | motoriste : Brasero, Granite, Alizor, Petit-Louis | châssis souple, équilibré, raide |
| Formule régionale, Espoirs, Legends (voitures identiques) | préparateur | ingénieur |
| Grand Prix, Hypercars, Endurance | moteur hybride | philosophie de voiture |
| Formule électrique | moteur électrique | gestion de batterie |
| Monoplaces | un des deux motoristes | réglage ovale, mixte ou routier |
| Stock-car, Camions, Late models, Anciennes | préparateur | alliance technique |
| Modifieds, Sprint, Midgets, Super-modifieds | bloc moteur | préparateur |
| GT, Tourisme | la voiture (donc son moteur) | soutien d'usine |
| Poids lourds, Rallycross, Drift | moteur | pression du turbo |
| Derby, Tondeuses, Monstres | une trouvaille | le reste de la machine |

- Chaque choix donne des crans sur les quatre axes de `13j-concepts.js` et remplace le concept de voiture. Les deux voitures ont le même matériel.
- **Solidité** : le moteur s'use à chaque course. Après sa révision (toutes les 2 à 8 courses), il perd de la puissance et casse de plus en plus. Le service technique révise tout seul s'il est confié à l'équipe.
- **Contrat** : une ou deux saisons (12 % moins cher). On peut changer d'avis jusqu'à la première séance.
- **Fidélité** : chaque saison ensemble fait gagner un peu partout. Le motoriste bon marché progresse trois fois plus vite. Après deux saisons et un championnat dans les trois premiers, le motoriste donne son moteur d'usine ; il le reprend si l'écurie finit au-delà de la 8e place.
- **Prix** : le moteur prend la place du poste « pièces » d'une course et des révisions ; le budget moyen ne change pas.
- Une écurie d'avant cette version garde son concept tant qu'elle n'a pas choisi de moteur.

### Époque de départ

`c.era` garde l'identifiant de l'époque choisie à la création (`docs/EPOQUES.md`). Le choix n'apparaît que si la catégorie a des époques et si `Inter.eraOf` existe : sans lui, la carrière ne saurait pas les suivre.
