# Le moteur du fun

> Mise à jour (fil 2.1) : chaque voiture a maintenant son pouvoir et son jeu à elle, voir `docs/IDEES-FUN.md`. Les listes de pouvoirs ci-dessous sont celles du départ.

Une seule base pour tout le fun, et pour toutes les voitures. Fait en janvier 2027 (fil 1.6 de la grande refonte).
Code : `js/15zzzi1-moteur-fun.js` (module `Fun`), `js/15zzzi-kartfun.js` (Kart fun), `js/15zzzi2-arene-fun.js` (arènes).
Banc : `node tools/harness/modes.js --only=fun`, `party`, `arene` ou `net`.

## Ce que voit le joueur

- **Course fun** : première carte de l'onglet FUN. N'importe quelle voiture, sur n'importe quel circuit de sa catégorie, environ trois minutes, 12 voitures.
- Les adversaires roulent avec toutes les voitures (toujours au moins une toute petite et une très grosse) ou avec la même que la tienne.
- Trois vitesses : Tranquille (0,8), Rapide (1), Folle (1,3). Gravité normale ou réduite.
- Dérapage : frein et volant, petit saut au début, puis un turbo au relâcher. Trois paliers, comme en Kart fun.
- Boîtes à objets, tapis de turbo, tremplins. En l'air, le volant fait des figures, et chaque figure donne du turbo.
- Vingt et un objets (liste plus bas). Un objet se lance avec la touche du boost (X), ou en touchant son bouton.
- Un pouvoir par voiture (six pour l'instant). Sa jauge se remplit en jouant. Il part avec le klaxon (H), ou en touchant son bouton.
- Le premier peut se protéger : le bouclier arrête tout, et un objet gardé en réserve (bouclier, banane, huile, mur, triple tir) se voit derrière la voiture et arrête un coup.
- **Ballons à crever** : trois ballons par voiture, deux minutes, cinq petites arènes tirées au sort.
- Rien ne casse : ni dégâts, ni crevaison, ni usure, ni voiture de sécurité.

## La règle : aucun code spécial par voiture

`Fun.fit` donne à toutes les voitures la même conduite de base, à peine nuancée par leur masse. Le reste du moteur ne lit que les champs communs
(`c.fit`, `c.fpw`, `c.fh`...). On ne teste jamais le nom d'un véhicule. La seule table par catégorie est `FUN_POWER_OF`, qui dit quel pouvoir elle a.

## Ajouter quelque chose

| Quoi | Où | Fil prévu |
|---|---|---|
| Un objet | `js/15zzzi3-objets-fun.js` : une ligne dans `FUN_ITEMS`, son dessin dans `FUN_ART`, son texte anglais ; s'il se pose ou roule, une ligne dans `FUN_THINGS` | |
| Un pouvoir | une ligne dans `FUN_POWERS`, puis `FUN_POWER_OF` | 2.1 |
| Un effet reçu | une ligne dans `FUN_HURT` (même fichier) ; le réseau l'accepte tout seul | 2.1 |
| Un jeu d'arène | un fichier comme `15zzzi2` : `Fun.onHurt`, `Fun.onTouch`, `Fun.onStep`, et `Game.derby.fun` | 2.5 |
| Une place de boîte ou de tremplin | `Fun.layout()`, calculée depuis le tracé du circuit | 2.4 |

Une ligne d'objet : `w` (chances en tête, au milieu, au fond), `def` (protège s'il est en réserve), `use` (effet), `ai` (quand l'adversaire s'en sert),
`aim` (voiture visée, décidée par le lanceur et envoyée aux autres joueurs), `count` (nombre de coups), `road` (jamais en arène).

Deux interdits : pas de `Math.random` dans ce qui change la course (le flashback et les replays rejouent la même chose), et pas de champ de voiture
qui ne soit pas un nombre ou un texte court, remis à zéro dans `clear()`.

## En ligne

- Salon : « Modifier la course », mode « Course fun », avec vitesse, adversaires et gravité. Les joueurs prennent tous la catégorie du salon ; les adversaires roulent avec toutes les voitures.
- Chaque joueur décide pour sa voiture, et l'hôte pour les adversaires : celui qui est visé dit s'il est touché.
- La position envoyée (`NetCodec`, version 16) contient aussi l'état fun (bouclier, géant, minuscule...), la hauteur du saut et les ballons.
- Les événements (objet lancé, pouvoir, boîte prise, choc) passent par un petit message `fx`. L'hôte refuse ce qui ne vient pas de la voiture du joueur, les mots inconnus, et plus de 15 messages par seconde (30 d'affilée). Il ne contient aucune donnée personnelle.
- L'arbitre connaît les vitesses, les tailles et les turbos du mode : pas de fausse alerte.
- Les boîtes, les tremplins et le plateau viennent de la graine commune : ils sont les mêmes chez tous.

## Ce qui n'est pas fait ici

- Les arènes en ligne, le drapeau et le ballon : fil 2.5. Le salon ne propose donc que la course.
- Choisir sa propre voiture chacun de son côté dans un salon.
- Un pouvoir vraiment propre à chaque voiture : fil 2.1.
- Pas essayé sur un vrai téléphone ni avec une vraie manette.

## Les objets, le dérapage et l'atelier (fil 2.2, janvier 2027)

| Objet | Effet |
|---|---|
| Turbo, Ressort, Potion géante | vitesse, saut, taille |
| Bouclier, Banane, Huile, Mur de pneus | protègent quand on les garde, gênent derrière quand on les pose |
| Missile, Triple tir | l'un suit sa cible, l'autre tire trois fois tout droit |
| Éclair, Encre | tous ceux de devant : minuscules, ou des taches sur l'écran (les adversaires ralentissent un peu) |
| Aimant, Échange | retient la voiture de devant ; prend sa place (moins de 130 m, même tour) |
| Cloche | arrête tout à 15 m et détruit les missiles proches : la défense du premier |
| Fusée | conduit toute seule 3,4 s, rien ne l'arrête ; surtout pour les derniers |
| Fantôme voleur | traverse tout et vole l'objet le plus proche |
| Rares : Trou noir, Clone, Pluie de ballons, Temps ralenti, Paquet mystère géant | le clone prend le prochain coup ; les ballons sont annoncés par leur ombre ; le paquet donne une boule géante, un méga turbo ou une super étoile |

Chaque objet s'explique en une phrase la première fois qu'on le ramasse. Les adversaires évitent ce qui traîne sur la piste, selon leur niveau.

**Dérapage parfait.** Frein et volant, petit saut, la jauge monte. Une zone dorée suit chaque palier : y relâcher donne un turbo plus long de 50 % ou plus, et la série
(jusqu'à 3) l'allonge encore. Mesuré avec le même pilote automatique, seul en piste, sur `kart1` et `kart3`, en distance parcourue en 90 s :
déraper simplement rapporte 4 à 6 %, bien déraper 8 à 10 %.

**Atelier.** Châssis, roues, moteur : cinq de chaque, 125 karts, tous ouverts dès le début (les étoiles n'achètent jamais de la vitesse). Chaque pièce donne et reprend
(`FUN.chas`, `FUN.roue`, `FUN.mot`, valeur d'un point dans `FUN.pt`). Mesuré seul en piste sur quatre circuits : de −1,4 à +0,8 % en moyenne par pièce,
pour un bruit de mesure d'environ 1 %. Les pièces se voient sur le kart (`parts`, `js/05t-kart.js`) et ne servent qu'en Kart fun.

Banc : `node tools/harness/modes.js --only=objets`. Pas essayé : vrai téléphone, vraie manette, avis d'un joueur.
