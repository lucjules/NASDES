# OVALIA : reprendre le travail

État au 27 décembre 2026, fin d'après-midi. Le travail a été mis en pause au milieu de la refonte en 21 lots, pour continuer depuis un autre compte.

| Fichier | Ce qu'on y trouve |
| --- | --- |
| Ce fichier | L'objectif, l'état de chaque lot, l'ordre conseillé, le texte à coller |
| [PLAN-21-LOTS.md](PLAN-21-LOTS.md) | Le plan complet, avec les fiches des 25 sports et les images |
| [REGLES-ET-PIEGES.md](REGLES-ET-PIEGES.md) | Les règles du projet et les pièges, à lire avant de coder |
| [FILS.md](FILS.md) | La marche à suivre commune à tous les fils de travail |

## L'objectif

Un jeu de course qui **fait vivre un pilote**, avec le niveau de soin de F1 25 et des idées à lui. À la fin, on doit pouvoir :

- créer sa petite écurie dès le premier kart, choisir son moteur, puis voir son local grandir de la camionnette au siège ;
- reconnaître chacun des 25 sports à ses gens, sa grille, ses discussions, son arrivée et sa récompense ;
- partir sur dix épreuves sur invitation, et rouler en kart dans six salles, à un et deux étages ;
- comprendre l'écran, les points, la pluie et les pneus sans notice ;
- jouer sans rien voir de faux : ni pièce qui dépasse, ni arbre plat, ni visage plat, ni scène vide.

Le jeu reste beau et fluide en Hyper Max, sur ordinateur d'abord, et jouable au téléphone.

## Où on en est

| Lot | État | Où |
| --- | --- | --- |
| 1. Ce qui gâche l'image | **En ligne** | PR 147 et 152, `docs/IMAGE.md` |
| 2. Caméras | **En ligne**, sept vues contrôlées | PR 148, 150, 187 et 203, `docs/CAMERAS.md` |
| 3. Écran de course | **En ligne** | PR 187 et 203, `docs/ECRAN.md` |
| 4. Avant la course | **En ligne** | PR 147 et 165, `docs/AVANT-COURSE.md` |
| 5. Personnages | **PRÊTS pour les autres fils** ; **en ligne** en entier : mécaniciens, pilotes au volant des 25 sports, visage du joueur, fluidité mesurée | PR 151, 153, 157, 178, 185, 192, `docs/PERSONNAGES.md` |
| 6. Création d'écurie | **En ligne** | PR 149 et 166, `docs/CARRIERE.md` (« Créer son écurie ») |
| 7. Points | **En ligne** | PR 172 et 173, `docs/POINTS.md` |
| 8. Discussions, kart | **En ligne** | PR 161, `docs/SCENES.md` |
| 9. Arrivées, première partie | **En ligne** | PR 159, 188, 193, 196, `docs/ARRIVEES.md` |
| 10. Arrivées, deuxième partie | **En ligne**, les 25 sports ont leur scène | PR 196, `docs/ARRIVEES.md` |
| 11. Avant le départ | **En ligne** : grille habitée, garage de qualifications, arrêts aux stands | PR 194 et 197, `docs/GRILLE.md`, `docs/QUALIFICATIONS.md` |
| 12. Nature et piste | **En ligne**, saules, fougères, bacs, eau, terre et public des petits gradins compris | PR 158, 187 et 200, `docs/NATURE.md` |
| 13. Épreuves, première partie | **En ligne** | PR 162, `docs/EPREUVES.md` |
| 14. Épreuves, deuxième partie | **En ligne**, les dix épreuves | PR 180, 187 et 193, `docs/EPREUVES.md` |
| 15. Ton local | **En ligne** | PR 177, `docs/LOCAL.md` |
| 16. Discussions, autres sports | **En ligne**, les 25 sports, la conférence de presse et les moments de carrière (`storyChain`) ; reste en texte l'interview d'après-course | PR 194 et 198, `docs/SCENES.md` |
| 17. Aides, volant, replay | **En ligne** ; retour de force à valider sur un vrai volant | `docs/AIDES.md`, `docs/REPLAYS.md`, `docs/PHOTO.md`, `docs/SON.md`, `docs/VOLANT.md` |
| 18. Kart en salle, un étage | **En ligne** | PR 164, `docs/SALLES.md` |
| 19. Kart en salle, deux étages | **En ligne** | PR 176, `docs/SALLES.md` (« Deux étages ») |
| 20. Variété du kart | **En ligne** | PR 187, `docs/SALLES.md` (« Dans ta carrière ») |
| 21. Contrôle final | **Fait** par sondage le 30 décembre 2026 | [CONTROLE-FINAL.md](CONTROLE-FINAL.md) |
| Tests plus rapides | Premier gain en ligne | PR 154, fin de `docs/TESTS-RAPIDES.md` |

« Quand c'est réussi » est écrit pour chaque lot dans le tableau de [PLAN-21-LOTS.md](PLAN-21-LOTS.md#le-plan-de-refonte). Un document cité avec une branche se lit sur cette branche : `git show origin/<branche>:docs/<fichier>`.

**Les pull requests en brouillon ne doivent pas être fusionnées telles quelles.** Elles laisseraient le jeu à moitié changé.

### Toutes les pull requests en brouillon

| Pull request | Branche | Contenu |
| --- | --- | --- |

Les autres branches `claude/project-thread-…` sont déjà fusionnées ou anciennes : rien à y reprendre pour ce plan.

### État au 30 décembre 2026, 1 h

Les fils 7, 8, 9 et 10 se sont arrêtés vers 19 h : limite d'utilisation du compte. Tout ce qu'ils avaient poussé est en ligne (PR 193 et 194). Rien d'autre n'est à récupérer.

**Depuis, en ligne le 30 décembre :** arrivées des 25 sports (PR 196), garage de qualifications et arrêts aux stands (PR 197), discussions des derniers sports et conférence de presse (PR 198).

**Reste :**
1. Les défauts restants et les points pas vus de [CONTROLE-FINAL.md](CONTROLE-FINAL.md).
2. L'interview d'après-course, encore en texte (fil 8, `docs/SCENES.md`).

Lancer **un seul fil à la fois** : quatre ensemble ont usé la limite en une heure et demie.

**Économiser la limite du compte.** Lire seulement ce que la consigne du fil demande, jamais un gros fichier en entier ; travailler par famille de sports, avec un lieu commun et ce qui change d'un sport à l'autre ; une planche d'images par famille au lieu d'une image par sport ; pousser après chaque famille ; ne pas attendre GitHub en boucle ; s'arrêter à l'heure dite, même si tout n'est pas fini, avec l'état écrit ici.

À rejouer au contrôle final, défauts vus par le joueur et corrigés : « tour NaN/NaN » (PR 179), pilote hors du siège après un choc (PR 181), commissaire en l'air dans un virage relevé et kart qui penche (PR 187).

Banc `son` : la mise en route avant le vent est réparée. Deux contrôles échouent encore certaines fois, les pneus qui crissent selon la dérive et le pied levé : à rendre stables. Banc `trophees` : échoue sur GitHub (page figée au chargement, aucun trophée jugé faux), passe ici ; il tourne maintenant seul.

## Lots pris

Chaque fil tient à jour **sa** partie, et seulement la sienne : ce qui est en ligne, ce qui reste. Compte : celui de la reprise (l'autre compte ne travaille pas pour le moment).

### Fil 1. Personnages

Lot 5. **Pris le 27 décembre 2026**, repris le 29. Une pull request par morceau.

**PERSONNAGES PRÊTS.** Les fils 7 (podiums), 8 (discussions) et 9 (grille et garage) peuvent s'en servir dès maintenant : tout est en ligne.

Mode d'emploi (détail : `docs/PERSONNAGES.md`) :

```js
Perso.fin(Game.lookLevel() >= 2);                                             // avant make : matières fines
if (await Perso.load()) {                                                     // faux : garder les anciennes figures
  const toi = Perso.make(Profils.joueur(Game.career, 'kart', { casque: false }));  // le visage réglé par le joueur (driver.look)
  const rival = Perso.make(Profils.pilote('kart', 3, { c1, c2, logos }));     // toujours le même pour un même numéro
  const meca = Perso.make(Profils.equipe('kart', 0, { c1, c2, logos })), mere = Perso.make(Profils.autour('kart', 0));
  await Perso.images(); scene.add(toi.root); toi.geste('salue'); toi.visage({ sourire: 0.7 });
  // à chaque image : toi.update(dt) ; à la fin : toi.dispose()
}
```

- Créer pendant un fondu, jamais en course (30 à 80 ms par personne). `lod(1)` en pied, `lod(0)` pour un visage en gros plan, `lod(2)` au-delà de 10 m.
- Les gestes (`Perso.GESTES`), les objets tenus (`p.tient`, `p.entre`) et les accessoires sont dans la documentation. Un geste ou une tenue qui manque s'ajoute dans `js/06h-gestes.js` ou `js/06i-tenues.js`, au plus petit.
- Un seul visage du joueur : `career.driver.look`. Ne pas en créer un deuxième.

En ligne depuis la reprise :
- PR 157 : ton pilote a un vrai corps dans le kart, la tondeuse, les sprint cars, les midgets, les modifieds et les poids lourds ; casques sculptés ; banc `pilotes`.
- PR 178 : le vrai corps pour les mécaniciens du garage des menus, l'équipe de ton arrêt, les gens des garages et les commissaires, dans la tenue de leur sport (`js/06l-proches.js`, `js/06e-mecanos.js`). Vu en Hyper Max. Bancs `mecanos`, `public`, `image`, `perso`.

- PR 185 : le vrai corps au volant des voitures fermées, des monoplaces et des voitures d'époque, avec son harnais. Banc `pilotes` : les 25 sports, tous les modèles, trois carrures, volant droit et braqué, rien ne traverse. Vu en Hyper Max en course, au cockpit, au garage, au replay et en écran partagé. Coût en course : environ 4 % de triangles et 20 dessins de plus avec 22 voitures.

- PR 192 : retoucher le visage et le corps de son pilote plus tard (Garage › Pilote › Visage et corps). Banc `creation`. Fluidité mesurée (chiffres dans `docs/PERSONNAGES.md`, « Coût ») ; mémoire des poses limitée.

Reste : rien dans ce lot. Pas essayé : une vraie carte graphique (les temps d'image sont mesurés sans), un vrai téléphone. Idée pour plus tard : des cheveux aux bords plus fins en gros plan.

### Fil 2. Création d'écurie, points et local

Lots 6, 7, 15. **Pris le 27 décembre 2026.** Branche de départ : `claude/project-thread-w97wp3` (PR 166).

En ligne depuis la reprise :
- Lot 6 (PR 166) : créer son écurie en huit étapes, départ en kart, niveau au volant qui règle les aides et les adversaires, histoire du karting accordée à
  ton écurie. Vu en Hyper Max et au petit téléphone (debout et couché), pas sur un vrai téléphone.
- Lot 7, les noms : Points, Pièces à dépenser, Confiance de l'écurie (ou Cote auprès des fans pour un patron), Ton argent, avec leur symbole, en français et en anglais (`docs/POINTS.md`).
- Lot 7, l'écran d'après-course : ta place, puis les points, les pièces, la confiance et l'argent qui montent l'un après l'autre, avec la raison et le détail (`js/15zzzp-bilan.js`).

- Lot 15 (PR 177) : le local en cinq niveaux visibles (camionnette, garage loué, atelier, usine, siège), derrière la page Course, l'accueil et la création. Écurie et argent est
  devenue une visite : chaque ancienne page est un endroit, avec sa fiche et ses gens. Agrandir ouvre un chantier de 5 à 16 jours, avec ses ouvriers et ses bâches ; à la fin, la
  toile tombe. Vu en Hyper Max, en qualité basse, au téléphone simulé (debout et couché) et en anglais. Pas essayé : un vrai téléphone, une vraie manette.

Reste : rien dans ces trois lots. Idées pour plus tard : le sigle et le blason sur l'écran de course ; des mécaniciens du garage avec le corps des personnages (fil 1).

Pour les autres fils : le niveau du local se lit avec `Local.lv(career)`, les pièces et leur place avec `Locaux.plan(niveau)`. Un lieu de discussion à l'écurie (fil 8) peut s'en servir.
Ajouté dans un module du fil 1 : la coiffe `chantier` (`js/06i-tenues.js`).

À savoir pour les autres fils : le visage du joueur est `career.driver.look`. `Profils.joueur(career, sport)` et `Toi.of(career)` le lisent tous les deux : pas de deuxième réglage.
Les textes de l'acte 1 (karting) ont une version « ton écurie » (`st.own`) : garder les deux.

### Fil 3. Avant-course, pneus pluie et écran de course

Lots 4, 3, contrôle du 2. **Pris le 27 décembre 2026.** Branche de départ : `claude/project-thread-5tfrl2` (PR 165).

En ligne depuis la reprise :
- Lot 4 (PR 165) : écran « Avant la course » (ciel, pluie tour par tour, plans comparés, pneus du départ), aussi pour les épreuves sur invitation sans relais ; kart et rallycross gardent leurs pneus toute la course ; intermédiaires en Grand Prix ; l'averse arrête la course sur ovale et sur terre. Vu en Hyper Max et au petit téléphone couché, pas sur un vrai téléphone.

- Lot 3 (PR 187) : une information, une place ; vue Cockpit presque vide ; cadran des monoplaces ; qualifications ; plan avec secteurs et zones d'aileron.

- Lot 2, contrôle des sept vues (PR 187 et 203) : regardées en Hyper Max en Grand Prix, kart, stock-car, GT, poids lourds et sprint car sur ordinateur, en Formule électrique, Grand Prix et kart au téléphone simulé. Corrigé : embarquées hors de l'arceau des sprint cars et regard relevé, logo planté sur le casque, ciel coupé et flammes énormes dans le rétroviseur, asphalte en dallage vu de près, classement qui couvrait la route dans les virages à gauche.
- Mesuré dans douze sports, sur ordinateur : la route une et deux secondes devant est visible au moins neuf fois sur dix (sauf la décalée du camion monstre), dans les sept vues.

Reste : rien dans ces lots. Pas essayé : un vrai téléphone, une vraie manette, et une course gagnée à la main dans chaque vue. Au téléphone, le classement couvre encore la route trois secondes plus loin dans les virages à gauche des ovales.

### Fil 4. Arbres, nature et piste

Lot 12. **Pris le 27 décembre 2026.** Branche de départ : `claude/project-thread-agponm` (PR 158).

En ligne depuis la reprise (PR 158) : arbres en volume qui ne tournent plus, dans tous les décors ; herbe et asphalte refaits ; postes numérotés avec panneau lumineux, drapeaux et tours de télévision le long des lignes droites ; lumière de nuit qui laisse à la piste sa vraie couleur.

- PR 187 : saules, fougères, cactus, roseaux et arbres en bacs en volume ; eau avec vagues et reflets ; terre, glace et gravier avec leurs traces ; congères continues ; buttes du désert ; vraies fleurs au Pré-Fleuri ; plus d'arbres dans la rivière.
- PR 200 : de vrais spectateurs dans les petits gradins (rallycross, Stade des Titans, Tilleuls, épingles du Col), à la place de boîtes de couleur.

Reste : rien de prévu. Vu en Hyper Max sur une vingtaine de circuits, de jour ; de nuit, sous la pluie et en qualité basse sur quatre. Pas essayé : une vraie carte graphique, un vrai téléphone.

### Fil 5. Kart en salle

Lots 18, 19, 20. **Pris le 27 décembre 2026.** Une pull request par lot.

En ligne depuis la reprise :
- Lot 18 (PR 164) : Halle aux Palettes, Vieux Cinéma (tracé refait : le premier virage ne bouchonne plus), kart électrique, soirée avec accueil et comptoir, écho, course en ligne en salle.

- Lot 19 (PR 176) : plusieurs étages par circuit, Parking Moins-Deux et Usine Haute. Les 82 circuits d'avant sont identiques, vingt tours sans changer d'étage par erreur.

- Lot 20 (PR 187) : Grande Serre, Hangar Ouvert, mini-kart, kart d'endurance, mini-course des Tilleuls, soirées d'hiver, recruteur, Nuit des Deux Étages.
  Contrôlé ensuite en Hyper Max : de jour, de nuit, sous la pluie, accueil, finale et comptoir. Trouvé et corrigé : l'accueil du Hangar et de la Serre était tout noir ou tout blanc
  à la première course (la lumière sous un toit se multipliait par elle-même quand le temps est figé). Nombre de tours vérifié en course rapide (six salles, deux karts), en soirée, l'hiver, à la mini-course et à la Nuit des Deux Étages : aucun « NaN ».

Reste : rien dans ces trois lots. Pas essayé : un vrai téléphone, une vraie manette.

### Fil 6. Épreuves sur invitation

Lots 13, 14. **Pris le 27 décembre 2026.** Branche de départ : `claude/project-thread-1as51q` (PR 162).

En ligne depuis la reprise : le système d'invitations et les trois premières épreuves (PR 162). Corrigé au passage : en endurance, le jour et la nuit ne défilaient pas (l'ambiance remettait le ciel à zéro après les relais).

Pour le fil 5 (kart en salle) : ajouter une épreuve = une ligne dans `EPREUVES` (`js/13p-epreuves.js`), voir « Ajouter une épreuve » dans `docs/EPREUVES.md`.

- Lot 14 : les 500 du Grand Ovale (rangs de trois, ballons) et les 6 Heures des Tondeuses (relais, fanfare). Vu en Hyper Max. Le son de la fanfare est écrit mais n'a pas pu être écouté ici.
- Lot 14 : la Montée du Belvédère (course de côte, deux montées) et le Duel des As (poursuite dans le stade). Au passage, le Stade des Titans a de vrais spectateurs à la place de boîtes de couleur (Très haut et Hyper Max).
- Lot 14 : la Ronde des Anciennes (image et gens d'époque, panneau du stand) et le Tour des Géants (camions de nuit, fumée de couleur, prix du public). Lettre d'invitation lisible en entier sur un petit téléphone couché.
- Lot 14 : le Derby d'Hiver (épaves décorées, arène sous la neige). Calendrier revu : le kart commence par les Tondeuses et les Glaces, « quatre par saison » en donne quatre (trois au pire).

Reste : rien dans ces deux lots. Les dix épreuves sont courues du début à la fin par le banc `epreuves`, et la preuve « même saison avec et sans l'épreuve » passe pour chacune. Pas essayé : un vrai téléphone, une vraie écoute du son (fanfare, foule).

### Fil 7. Podiums, un par sport

Lots 9, 10. **Pris le 29 décembre 2026.** Une pull request pour deux ou trois sports. État sport par sport : `docs/ARRIVEES.md`.

En ligne depuis la reprise :
- PR 159 : le moteur des arrivées (la fête se joue sur le vrai circuit, à la même heure, sous le même ciel), le kart, et la fin de course hors podium : ta voiture rentre, ton mécano t'attend, une phrase sur ta course. Les autres sports gardent leur ancienne fête (`PodiumAncien`) jusqu'à leur fiche.
- PR 188 : formule régionale, formule Espoirs et Grand Prix : chacun son lieu, sa scène, sa récompense et sa fin de course hors podium. Vus en Hyper Max : gagné, 2e, 3e, 9e, abandon, nuit, pluie, anglais, petit téléphone. Les sons (hymne) sont écrits mais n'ont pas pu être écoutés ici.
- Formule électrique, monoplaces d'ovale et GT, vues dans les mêmes conditions.

- PR 196, 30 décembre, branche `claude/arrivees-familles` : les 18 derniers sports, par famille (`15zfd` à `15zfg`). **Les 25 sports ont leur scène.** Vus en qualité 6 : gagné, 3e sous la pluie, 9e, abandon, nuit ; une image par famille en Hyper Max. Les coupes n'étaient pas dorées mais noires sous Hyper Max : réparé (`K.mat`). Au derby, une voiture détruite ne « rentre » plus en roulant.

Reste : écouter les sons sur un vrai appareil ; voir une fin de course jouée en entier dans chaque sport (fait seulement par le banc, course raccourcie) ; un vrai téléphone.

- 30 décembre, branche `claude/arrivees-fin` : l'ancienne fête (`PodiumAncien`, 355 lignes) est retirée. Hors podium, ton mécano se met à côté de toi, la main sur ton épaule : l'accolade de profil se lisait comme un baiser. Les 18 dernières fiches regardées au petit téléphone, en anglais, à la 2e place. Le banc `fiches` lit le genre de fête dans la vraie fiche.

**Les lots 9 et 10 sont finis.** Rien à reprendre, sauf ce que le contrôle final trouvera.

Ajouté dans un module du fil 1 : les dents gardent leur détail fin au niveau 1 (`js/06g-perso.js`), une bouche ouverte montrait des trous.

### Fil 8. Discussions en 3D

Lots 8, 16. **Pris le 29 décembre 2026.** Branche de départ : `claude/project-thread-hs2r8c` (PR 161). Mode d'emploi : `docs/SCENES.md`.

En ligne depuis la reprise :
- Lot 8 (PR 161) : toute la saison de kart en 3D (prologue, trois saisons, glace, gala, moments de carrière, bilans), onze lieux, « Passer », sons. L'image noire venait d'un vrai défaut : un menu resté ouvert dessous coupait le dessin. Les textes suivent maintenant le vrai calendrier (nombre de manches et de karts, piste de la finale), et le champagne « pour les grands » n'est dit qu'à un enfant. Vu en Hyper Max, en qualité basse, en anglais et au téléphone simulé.

- Lot 16 (30 décembre, branche `claude/scenes-familles`) : les 18 sports qui manquaient, par famille. Circuit (GT, endurance, hypercars, tourisme, poids lourds, monoplaces d'ovale), petits ovales et terre (late models, legends, super-modifieds, modifieds, sprint cars, midgets, anciennes), rallycross et drift, derby, tondeuses et camions monstres. Lieux : `js/06p-lieux-familles.js` ; paroles : `js/15zqc-recits-familles.js`. La conférence de presse (`showPress`) est en 3D aussi. Vu en qualité 6, une ou deux images par famille en Hyper Max et au petit écran 740 × 360 en anglais.

- `storyChain` (30 décembre, deuxième passage) : l'ouverture, le rival (son vrai visage), le premier week-end, la rancune, le sponsor insistant, la promotion, le titre, les offres, la relève… se jouent en 3D dans tous les sports. Le rival se présente après l'arrivée dans le sport ; une première victoire n'est plus racontée deux fois. Vu en qualité 6 en GT, sprint car, drift, tondeuse (740 × 360, en anglais), stock-car et kart, et en Hyper Max en GT, midget, rallycross et derby. Banc `scenes` (partie E).

Reste : l'interview d'après-course (`showInterview`), encore dans la fenêtre de texte.

Prochaine étape exacte : dans `js/15d-career-ui.js`, faire jouer `showInterview` par `histPlay` au lieu `@ici`, comme `showPress` dans `js/15v-career4.js` : la question dite par Lou (`lou`, micro), les trois réponses en `ask` avec `ton` et `fait`, et une quatrième, « Passer », sans effet. Avant, adapter le banc `confort` (ligne 99), qui clique dans la fenêtre `#story`.

Pas essayé : un vrai téléphone, une carrière entière d'un bout à l'autre dans chaque sport, le son de chaque lieu à l'oreille. Bancs adaptés mais pas relancés ici (GitHub les passe) : `recit`, `epreuves`, `developpement`, `journal`, `calendrier`, `mecanos`, `trophees`, `local`, `creation`, et `tools/audit/` (`intersaison`, `patron`, `ecuries`).

Pour les autres fils : `S.voiture`, `S.foule`, `O.auto`, `O.maison`, `O.fourgon` (`js/06m-plateau.js`) servent à tout décor à part. Modifié chez un autre fil : `js/16-main.js` dessine la discussion avant `Game.render`.

### Fil 9. Grille et garage de qualifications

Lot 11. **Pris le 29 décembre 2026.** Une pull request par morceau.

En ligne depuis la reprise :
- La grille habitée dans les 25 sports (`docs/GRILLE.md`) : du monde autour de chaque voiture, une scène par sport (prégrille du kart, hymne, tirage au sort, juges, maire…), tout le monde court au bord avant les feux, un bouton passe la présentation puis le tour de lancement ou de formation. Vu dans les 25 sports, de jour, de nuit, sous la pluie, au petit téléphone simulé. Pas essayé : un vrai téléphone, une vraie manette, une course en ligne à plusieurs.

Fait le 30 décembre 2026, branche `claude/garage-qualifs` (`docs/QUALIFICATIONS.md`) :
- **Le garage de qualifications**, dans tous les sports : ta voiture dans ton vrai box, ou sous la tente, devant la remorque ou la camionnette selon la fiche du sport (`abri`). Pilote assis, trois ou quatre personnes, écran des temps en direct, même ciel que la séance. Hors Grand Prix, le chrono attend que tu sortes. Il est aussi derrière l'écran des éliminés.
- **Les arrêts aux stands** vus en images en Grand Prix, stock-car, GT et monoplace d'ovale, puis corrigés : plus personne ne traverse la voiture, l'essence se branche sur la carrosserie, les vieilles roues et le cric restent à leur place.
- Pull request 197. Vu en qualité 6 dans les 22 sports qui ont des qualifications (derby, camions monstres et drift n'en ont pas), de nuit, sous la pluie, à 740 × 360, et en Hyper Max (Grand Prix, stock-car). Bancs `garage-qualifs`, `arrets`, `mecanos` (arrêts), `qualifs-1`, `superpositions-1`, et le week-end joué en kart, stock-car, sprint car, Grand Prix et super-modified.

Pas essayé : un vrai téléphone, une vraie manette, une vraie carte graphique ; les bancs `qualifs-2` et `weekend-2` à `weekend-4`.

Reste, prochaine étape exacte : au contrôle final (fil 11), jouer une vraie séance de qualifications en Grand Prix et en kart, du box à la grille, à la manette. Sur un ovale en Hyper Max, le garage du stock-car dessine 1,3 million de triangles, au-dessus du repère de 1,2 million : si ça saccade, alléger les gens des stands voisins (`Garages`).

Ajouté dans des modules du fil 1 : `Fig.forme` (dessiner un objet dans la matière des silhouettes), `o.hab`, `o.loin`, `o.fin`, `o.simple` et `Proches.prepare` ; corrigé : un corps restait figé après une coupe de caméra. Dans ceux du fil 7 : `Podium.construit` et `Podium.fiche` servent à d'autres scènes.

### Fil 10. Volant, replays gardés et photo

Lot 17. **Pris le 27 décembre 2026.** Branche de départ : `claude/project-thread-tx0lot` (PR 156). Une pull request par point.

- Replays gardés : en ligne (PR 156, `docs/REPLAYS.md`). Limite 20 replays et 60 Mo, effaçables. Pas essayé : un vrai téléphone, un replay d'une course en ligne.
- Réglages photo : en ligne (`docs/PHOTO.md`). Vu en Hyper Max, au petit téléphone simulé et en anglais. Pas essayé : une vraie carte graphique, un vrai téléphone, une vraie manette.
- Bruit du vent selon la vue, la voiture et la vitesse, avec son réglage : en ligne (`docs/SON.md`). Mesuré, pas écouté par une oreille humaine.
- Retour de force du volant : en ligne (`docs/VOLANT.md`). Force, secousses et sens réglables ; rien ne change sans volant compatible. **Essayé avec un faux volant seulement** : à valider sur un vrai, liste à la fin de `docs/VOLANT.md`.
- Reste du lot 17 : cette validation, et l'essai sur un vrai téléphone et une vraie manette.

Ajouté pour tous : `Input.padOut.fin`, la direction demandée par la manette ou le volant ; `tools/harness/faux-volant.js`, un volant simulé pour les bancs.

### Fil 11. Contrôle final en jeu

Lot 21. **Fait** par sondage : résultats, preuves et restes dans [CONTROLE-FINAL.md](CONTROLE-FINAL.md).

## Ce qui reste, lot par lot

### Lot 2 : caméras
**Fait** : sept vues regardées et corrigées (PR 187 et 203). À essayer sur un vrai téléphone.

### Lot 3 : écran de course
**Fait** (PR 187 et 203, `docs/ECRAN.md`). Vu en Hyper Max : classement, cadran des monoplaces, plan avec secteurs et ailerons, Cockpit presque vide et volant très tourné, qualifications (un encart, menu d'une page, écran du volant), mots de 2026, éléments déplacés à la souris.
À revoir au lot 21 : au téléphone, le classement couvre encore la route au loin dans les virages à gauche des ovales.

### Lot 5 : personnages
1. Voitures ouvertes : **fait** (PR 157). Vu en Hyper Max : cockpit, Kart fun, garage vue casque, replay, écran partagé.
2. Le banc `pilotes` mesure que rien ne traverse la tôle ; `tools/perso/studio.js` et `tools/perso/contextes.js` font les images.
3. Mécaniciens, équipes aux stands (PR 178), pilotes des voitures fermées et des monoplaces (PR 185) : **fait**.
4. Visage du joueur : **fait** (`driver.look`, réglé à la création, retouché au garage, lu par `Profils.joueur` à travers `Toi`).
5. Fluidité : **mesurée** (`docs/PERSONNAGES.md`, « Coût »). Piège : `js/06k-pilotes.js` reste juste avant `js/17-pwa.js` dans `index.html`.

### Lots 8 et 16 : discussions en 3D
Les 25 sports sont faits, la conférence de presse et les moments de carrière aussi. Reste l'interview d'après-course, encore en texte (voir « Fil 8 »).

### Lots 9 et 10 : arrivées
Finis. Les 25 fiches sont en ligne et l'ancienne fête est retirée.

### Lot 11 : avant le départ
Fini : la grille (`docs/GRILLE.md`), le garage de qualifications et les arrêts aux stands (`docs/QUALIFICATIONS.md`). Petites suites possibles : voir « Fil 9 ».

### Lot 12 : nature et piste
Fini : voir « Fil 4 » et `docs/NATURE.md`.

### Lots 13 et 14 : épreuves sur invitation
Fini : les dix épreuves et les mini-championnats (PR 162, 180, 182, 184 et celle du Derby).

### Lot 17 : volant, vent, replays, photo
Fait : replays gardés après avoir fermé le jeu, réglages photo, vent selon la vue, retour de force (Chrome et Edge sur ordinateur). Reste : l'essayer sur un vrai volant, avec la liste à la fin de `docs/VOLANT.md`.

### Lots 18 à 20 : kart en salle
Détail : `docs/SALLES.md`.
1. Lot 18 : fini, PR 164.
2. Lot 19 : fini, PR 176.
3. Lot 20 : fini, PR 187.

### Tests
Accélérer `contexte`, `effets`, `public`, `garage`, `modeles`, `sechage`. Chercher un défaut rare : au petit téléphone, avec l'affichage façon télé, le bouton BOOST a touché le bouton MENU une fois sur trois. But : un passage complet en moins de 30 minutes.

## Le contrôle final (lot 21)

Une fois tout en ligne, une session neuve joue une partie entière **par sport**, en Hyper Max, les fiches de [PLAN-21-LOTS.md](PLAN-21-LOTS.md) à la main :

1. création d'écurie, discussion, avant-course, grille, course dans chaque vue, arrêt, arrivée, points ;
2. avec et sans pluie, de jour et de nuit, bien classé, mal classé et en abandon ;
3. les dix épreuves sur invitation, les six salles, une ancienne sauvegarde, l'anglais, le téléphone ;
4. chaque ligne du tableau des 21 lots, et chaque défaut de la partie « Tes défauts », vus en image ;
5. à la fin, une liste honnête de ce qui reste et de ce qui n'a pas pu être essayé.

## Ordre conseillé

1. Mettre en ligne ce qui est presque prêt : épreuves (13), kart en salle (18), création d'écurie (6), avant-course (4).
2. Finir les personnages (5), car les lots 8 à 11 en dépendent.
3. Arrivées (9, 10), discussions (8, 16), grille et garage (11), nature (12).
4. Le reste de l'écurie (7, 15), des épreuves (14), du kart en salle (19, 20) et le lot 17.
5. Le contrôle final (21).

## Texte à coller dans le nouveau compte

Avant : connecter GitHub (compte propriétaire du dépôt) et ouvrir le dépôt `lucjules/NASDES`.

> Reprends le travail sur mon jeu OVALIA, dans le dépôt `lucjules/NASDES`. Il a été mis en pause au milieu d'une refonte en 21 lots, et tu n'as aucun souvenir de ce travail.
>
> Lis d'abord sur main `docs/reprise/REPRISE.md`, puis `docs/reprise/REGLES-ET-PIEGES.md` et `docs/reprise/PLAN-21-LOTS.md`. Regarde ensuite les pull requests ouvertes : c'est le travail commencé, garde-le et termine-le, ne le recommence pas.
>
> J'ai déjà donné mon feu vert pour tout le plan. Prends les décisions toi-même et avance dans l'ordre conseillé, avec plusieurs chats si c'est possible. Tu peux fusionner toi-même une pull request quand tu l'as vérifiée dans le jeu. Mets `docs/reprise/REPRISE.md` à jour à chaque lot terminé. Termine par le contrôle final du lot 21, puis fais-moi une liste honnête de ce qui reste.
>
> Réponds-moi en français simple et court.

Si le nouveau compte utilise un projet, coller aussi la partie 1 de `REGLES-ET-PIEGES.md` dans ses instructions.
