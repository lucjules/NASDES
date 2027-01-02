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
- Sept objets. Un objet se lance avec la touche du boost (X), ou en touchant son bouton.
- Un pouvoir par voiture (six pour l'instant). Sa jauge se remplit en jouant. Il part avec le klaxon (H), ou en touchant son bouton.
- Le premier peut se protéger : le bouclier arrête tout, et une banane ou un bouclier gardé en réserve arrête une fusée.
- **Ballons à crever** : trois ballons par voiture, deux minutes, cinq petites arènes tirées au sort.
- Rien ne casse : ni dégâts, ni crevaison, ni usure, ni voiture de sécurité.

## La règle : aucun code spécial par voiture

`Fun.fit` donne à toutes les voitures la même conduite de base, à peine nuancée par leur masse. Le reste du moteur ne lit que les champs communs
(`c.fit`, `c.fpw`, `c.fh`...). On ne teste jamais le nom d'un véhicule. La seule table par catégorie est `FUN_POWER_OF`, qui dit quel pouvoir elle a.

## Ajouter quelque chose

| Quoi | Où | Fil prévu |
|---|---|---|
| Un objet | une ligne dans `FUN_ITEMS`, son dessin dans `FUN_ART`, son texte anglais | 2.2 |
| Un pouvoir | une ligne dans `FUN_POWERS`, puis `FUN_POWER_OF` | 2.1 |
| Un effet reçu | un cas dans `Fun.hurt`, un mot dans `WHY` et dans la liste de `NetRace.onFx` | 2.1, 2.2 |
| Un jeu d'arène | un fichier comme `15zzzi2` : `Fun.onHurt`, `Fun.onTouch`, `Fun.onStep`, et `Game.derby.fun` | 2.5 |
| Une place de boîte ou de tremplin | `Fun.layout()`, calculée depuis le tracé du circuit | 2.4 |

Une ligne d'objet : `w` (chances en tête, au milieu, au fond), `def` (protège s'il est en réserve), `use` (effet), `ai` (quand l'adversaire s'en sert).

Deux interdits : pas de `Math.random` dans ce qui change la course (le flashback et les replays rejouent la même chose), et pas de champ de voiture
qui ne soit pas un nombre ou un texte court, remis à zéro dans `clear()`.

## En ligne

- Salon : « Modifier la course », mode « Course fun », avec vitesse, adversaires et gravité. Les joueurs prennent tous la catégorie du salon ; les adversaires roulent avec toutes les voitures.
- Chaque joueur décide pour sa voiture, et l'hôte pour les adversaires : celui qui est visé dit s'il est touché.
- La position envoyée (`NetCodec`, version 13) contient aussi l'état fun (bouclier, géant, minuscule...), la hauteur du saut et les ballons.
- Les événements (objet lancé, pouvoir, boîte prise, choc) passent par un petit message `fx`. L'hôte refuse ce qui ne vient pas de la voiture du joueur, les mots inconnus, et plus de 15 messages par seconde (30 d'affilée). Il ne contient aucune donnée personnelle.
- L'arbitre connaît les vitesses, les tailles et les turbos du mode : pas de fausse alerte.
- Les boîtes, les tremplins et le plateau viennent de la graine commune : ils sont les mêmes chez tous.

## Ce qui n'est pas fait ici

- Les arènes en ligne, le drapeau et le ballon : fil 2.5. Le salon ne propose donc que la course.
- Choisir sa propre voiture chacun de son côté dans un salon.
- Une vingtaine d'objets, et un pouvoir vraiment propre à chaque voiture : fils 2.1 et 2.2.
- Pas essayé sur un vrai téléphone ni avec une vraie manette.
