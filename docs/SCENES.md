# Discussions en 3D (lots 8 et 16)

Une discussion se joue dans un vrai lieu, avec les corps de `Perso` : ils parlent, écoutent, se regardent, tiennent des objets ; la caméra change de plan à chaque réplique ; chaque lieu a son bruit. Le bouton « Passer » (ou Échap) saute jusqu'au prochain choix ou à la fin, avec les mêmes effets. Sans le corps (vieux navigateur), les portraits dessinés reviennent.

## Où est quoi

| Fichier | Rôle |
|---|---|
| `js/06m-plateau.js` | `Plateau.Scene` : ciel, sol, lisière, relief, arbres, foule, véhicules du jeu ; `Plateau.O` : fourgon, voitures, maisons, tentes, tribunes, projecteurs, pluie, neige, fumée… |
| `js/06n-lieux-kart.js` | les lieux du kart : `tilleuls`, `aube`, `maison`, `chezteo`, `arena`, `vignes`, `plage`, `docks`, `valmont`, `lac`, `gala` |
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

## Où on en est

- **Kart (lot 8)** : tous les lieux et toute la saison sont mis en scène, vus en Hyper Max, en qualité basse, au téléphone simulé (debout et couché) et en anglais.
- **Autres sports (lot 16)** : à faire. Leurs lieux (`garage`, `ovale`, `speedway`, `bureau`, `paddock`, `ville`, `port`, `terre`, `stands`) gardent les portraits dessinés. Restent aussi en texte : `storyChain` (`15b-meta-ui.js`) et la conférence de presse, `showPress` (`15v-career4.js`).
