# Discussions en 3D (lots 8 et 16)

Une discussion se joue dans un vrai lieu, avec les corps de `Perso` : ils parlent, écoutent, se regardent, tiennent des objets ; la caméra change de plan à chaque réplique ; chaque lieu a son bruit. Le bouton « Passer » (ou Échap) saute jusqu'au prochain choix ou à la fin, avec les mêmes effets. Sans le corps (vieux navigateur), les portraits dessinés reviennent.

## Où est quoi

| Fichier | Rôle |
|---|---|
| `js/06m-plateau.js` | `Plateau.Scene` : ciel, sol, lisière, relief, arbres, foule, véhicules du jeu ; `Plateau.O` : fourgon, voitures, maisons, tentes, tribunes, projecteurs, pluie, neige, fumée… |
| `js/06n-lieux-kart.js` | les lieux du kart : `tilleuls`, `aube`, `maison`, `chezteo`, `arena`, `vignes`, `plage`, `docks`, `valmont`, `lac`, `gala` |
| `js/06o-lieux-sports.js` | formules, ville, stock-car, camions : `paddock`, `espoirs`, `simu`, `bureau`, `boxgp`, `ville`, `port`, `ovale`, `ovalesoir`, `speedway`, `garage` |
| `js/06p-lieux-familles.js` | les autres sports, par famille : un bâtisseur commun, puis ce qui change d'un sport à l'autre |
| `js/15zqb-recits-sports.js`, `js/15zqc-recits-familles.js` | l'histoire de chaque sport (`recitSport`) et ses personnages (`persoSport`) : données seulement |
| `js/15zqa-scenes3d.js` | `Scene3D` : les personnages, les objets tenus, les plans, la buée, les sons, le portrait de la radio |
| `js/15zq-histoire.js` | le lecteur (`Game.histPlay`), « Passer », et `Hist.lieu` : le vrai lieu d'une scène |
| `js/15zp-histoire-acte1.js`, `js/13h-recit.js` | le karting et les moments de toute carrière, avec leur mise en scène |
| `tools/scenes/planche.js` | les images : un lieu plan par plan, ou une scène carte par carte, dans le vrai jeu |
| `tools/harness/scenes.js` | le banc |

![Six moments de la saison de kart, en Hyper Max](captures/scenes/kart.jpg)

## Écrire une carte

```js
{ w: 'teo', at: '@next', d: { cam: 'gros', g: 'hausse', v: { sourire: 0.3 }, obj: 'casque', avec: ['odile'], ev: 'grille',
    qui: { h: { g: 'casque_bras', obj: 'casque', vers: 'teo' }, odile: { v: { fronce: 0.3 } } } }, t: HT('Français', 'English') }
```

- `at` : un lieu, ou `'@next'` (la manche qui vient), `'@ici'` (celle qui vient de finir), `'@fin'` (la finale), `'@sport'` (le lieu de ce sport). Le calendrier d'une carrière est tiré au sort : une phrase ne nomme jamais une piste en dur. Paramètres : `{next}`, `{fin}`, `{nr}` (manches), `{nk}` (karts au départ).
- `tr: 'kart5', nuit: 1` sur une scène : elle attend cette piste, la nuit.
- `d` est facultatif : sans lui, plans et gestes sont choisis seuls. `cam` : `large`, `deux`, `epaule`, `gros`, `pilote`, `reac:clé`, ou un plan du lieu (`S.cams`). `ev` : `grille`, `portes`, `passage` (les voitures passent maintenant).
- Trois personnes au plus en face du pilote. Quand quelqu'un arrive, un fondu cache le changement.

## Ajouter un lieu

`Plateau.LIEUX.nom = { h, a, b, c, build(S) { … } }`, puis `HIST_AT.nom` et `HIST_PLACES.nom`. On parle autour de l'origine ; la caméra reste du côté z > 0. Elle voit donc le fond (z < 0), la gauche (pilote filmé) **et la droite** (celui qui parle) : les trois côtés doivent être remplis. Le soleil vient de la gauche et de devant (x < 0, z > 0), sinon le visage de celui qui parle est dans l'ombre. Fermer l'horizon avec `S.lisiere` et `S.relief`.

`node tools/scenes/planche.js dossier --lieu=nom --qui=sam` montre tous les plans en Hyper Max ; `--scene=pro_a --choix=1 --own` joue une scène ; `--mobile --w=844 --h=390 --lang=en` au téléphone et en anglais ; `--lv=1` en qualité basse.

## L'image noire (réglé)

Au tout premier lancement, un menu (« Bienvenue ») reste ouvert, et `Game.render` s'arrête net quand un menu opaque est ouvert. La scène 3D était dessinée dans `Game.render` : elle ne l'était donc jamais. C'était un vrai défaut. Elle passe maintenant avant, dans la boucle du jeu (`16-main.js`). Le banc `scenes` rejoue ce cas.

## Pièges

- La première création d'un personnage prend 30 à 80 ms : toujours pendant un fondu.
- Une voiture garée se bâtit avec `S.voiture` (sans pilote, casque dans le baquet pour un kart) ; `S.passage` met de vrais pilotes au volant.
- Le pilote, sa mère, son père et Sam viennent de la carrière (`Profils.joueur`, `Toi`) : pas de deuxième visage.
- `16-main.js` reste le dernier script de `index.html` ; tout nouveau fichier va aussi dans `FILES` de `sw.js`.
- Un mot peint sur un panneau passe par `T()` ; sa traduction est en tête du fichier du lieu.

## L'histoire que chaque sport raconte

| Sport | Scène de départ | Ce qui te fait avancer |
|---|---|---|
| Kart | ton mécano ouvre la camionnette à 6 h du matin | battre Téo, le fils du concessionnaire |
| Formules et Grand Prix | un simulateur, un contrat posé sur la table | le volant de l'équipe au-dessus |
| Formule électrique | une ville qui ferme ses rues pour toi | finir avec 1 % de batterie |
| Monoplaces d'ovale | un ancien te fait marcher le long du mur | les 500 du Grand Ovale |
| GT et tourisme | un client riche cherche un coéquipier rapide | un contrat d'usine |
| Endurance et Hypercars | un casque posé sur un lit de camp | les 24 Heures des Peupliers |
| Poids lourds | un routier te prête son vieux camion | payer ton propre camion |
| Stock-car, Camions, Late models | le petit ovale de ta ville, ton nom peint à la main | la grande équipe qui te suit du haut des tribunes |
| Anciennes | une voiture retrouvée sous une bâche | la restaurer pièce par pièce |
| Legends, Super-modifieds, Modifieds, Sprint cars, Midgets | la route, la remorque, un motel par soir | vivre des primes |
| Rallycross | une clairière dans la brume | être invité en glace |
| Drift | un parking la nuit, des notes au marqueur | être reconnu par les juges |
| Derby, Tondeuses, Camions monstres | une affiche collée sur un mur | devenir la vedette du comté |

## Les lieux et les gens de chaque sport

| Sport | Lieux | Qui te parle | L'objet |
|---|---|---|---|
| GT | `hospi` | Edgar Castellan, client et coéquipier | la terrasse des invités |
| Endurance | `stands` | Bérénice Arbelot, Noa | ton casque sur le lit de camp, la grande roue |
| Hypercars | `boxhyper` | Théa Vandel, ingénieure | les disques encore rouges |
| Tourisme | `paddocktour` | Nour Khelifi ; Gus Péralta, ton rival | les plaques de lest |
| Poids lourds | `routiers` | Raoul Bastide, routier | le vieux camion, le grill |
| Monoplaces d'ovale | `speedway` | Wendell Pike, ancien vainqueur | le mur |
| Late models | `ovaleville` | Josette Pradel, peintre en lettres | les pots de peinture |
| Legends | `motel`, `ovaleclub` | Fernand Loubet, Lili | le tableau du club |
| Super-modifieds | `motel`, `ovaleforge` | Rita Solano, soudeuse | le châssis nu, les étincelles |
| Modifieds | `motel`, `terre` | Gaby Fontanel, Jade Lasserre | le tracteur |
| Sprint cars | `motel`, `terre` (nuit) | Otto Kessling | la remorque, l'aileron |
| Midgets | `motel`, `terre` (fanions) | Achille Bonnard, collectionneur | les papiers de la voiture |
| Anciennes | `garage`, `ovaleretro` | Lucien Farge | la bâche |
| Rallycross | `clairiere` | Aino Lehtola | le brasero, l'invitation sur la glace |
| Drift | `parking` | Mika Toran ; Selma Roque, juge | les ardoises |
| Derby | `affiche`, `arene` | Bébert Moulinet, soudeur | l'affiche, le tas d'épaves |
| Tondeuses | `affiche`, `kermesse` | Firmin Lavigne, maire ; Ginette | le nain doré et le jambon |
| Camions monstres | `affiche`, `stade` | Roxane Tonnerre, animatrice | les voitures à écraser |

- `motel`, `terre` et `affiche` sont bâtis une fois : la voiture, l'affiche et l'heure suivent le sport de la carrière.
- En GT, endurance et hypercars, le lieu `paddock` d'une scène devient `hospi` (`Hist.lieu`) : plus de formules dans le paddock des GT.
- Une réponse peut changer autre chose que le récit : `fait: () => …` dans `ask`, `ton` (petit mot avant la réponse), `p` (paramètres du texte). C'est ce qu'utilise la conférence de presse (`Game.showPress`, lieu `presse`).

## Les moments de toute carrière

Les conditions et les textes sont dans `STORY` (`13b-meta.js`) ; la mise en scène est dans `STORY_JEU` (`15zqc-recits-familles.js`), une ligne par moment ; `storyScene` en fait une scène, que `Game.storyChain` donne à `histPlay`.

- `J.dit(d, w)` : le texte du moment, raconté, ou dit par `w`. `J.pil(id, rôle)` : un pilote du plateau (clé `d12`), avec le visage qu'il a sur le podium et les couleurs de son écurie.
- Ordre d'une carrière neuve : l'ouverture, l'arrivée dans le sport (le chef se présente), puis le rival (`Recit.attend`).
- `m: 'm_win1'` dans `STORY` : quand le récit raconte déjà ce moment (première victoire, premier podium, titre), une seule scène est jouée.
- Course de nuit : un lieu de nuit (`LIEU_NUIT`), sinon la salle de presse. Un texte ne contredit pas le ciel.
- Images : `node tools/scenes/planche.js dossier --cat=gt --scene=prologue,rival_intro`. Bancs : `if (G.histNow()) G.histStop()` ferme la scène ouverte ; `G.histFinir(k)` la joue sans image ; avec `Hist.auto`, tout se joue seul.

## Où on en est

- **Kart (lot 8)** : tous les lieux et toute la saison sont mis en scène, vus en Hyper Max, en qualité basse, au téléphone simulé (debout et couché) et en anglais.
- **Autres sports (lot 16)** : les 25 sports ont leur lieu, leurs gens, leur arrivée, ce qui les fait avancer, leur première victoire et leur premier podium (30 décembre). Plus aucun lieu de l'histoire ne garde les portraits dessinés.
- **Conférence de presse** : en 3D, dans une salle commune à tous les sports ; ton chef est à côté de toi.
- **Moments de toute carrière** (`Game.storyChain`, 30 décembre) : ouverture, rival, premier week-end, rancune, sponsor insistant, promotion, titre, offres, relève… en 3D dans tous les sports.
- **Interview d'après-course** (`showInterview`, `15d-career-ui.js`) : même lieu que la conférence, Lou te tend le micro, trois réponses et « Passer ». Image : `planche.js --scene=interview`.
