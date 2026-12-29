# Discussions en 3D (lots 8 et 16)

État au 27 décembre 2026 : **en pause, rien n'est en ligne**. Le code est écrit pour la saison de kart. Un seul essai a été fait :
le lieu `tilleuls`, une carte, qualité basse, sans erreur (`captures/scenes/tilleuls-premier-essai.jpg`). Les autres lieux, les
autres plans, Hyper Max, les sons et le bouton « Passer » n'ont jamais été essayés. Aucun banc de jeu n'a été lancé.

**À vérifier en premier** : pendant cet essai automatique, l'image restait noire (`Scene3D.plan.t` bloqué à 0), alors qu'un appel
direct à `Scene3D.image()` dessinait bien la scène. La boucle du jeu n'appelait donc pas `image()`. Cause non trouvée : soit
la page d'essai, soit un vrai défaut du jeu. Suivre `frame()` dans `16-main.js` puis `render()` dans `15-game.js`.

## But final

- Plus aucun visage plat dans les discussions : de vrais corps (`Perso`), un vrai lieu, des gestes, des regards, une caméra, un son.
- Lot 8 : « La saison de kart entière se joue sans visage plat ».
- Lot 16 : « Chaque sport a son lieu et ses gens ».
- Toute scène peut se passer (bouton « Passer » ou Échap), sauf un choix, qui reste au joueur.
- À juger sur des images, en Hyper Max. La fluidité et les niveaux bas aussi.

## Ce qui est écrit

| Fichier | Rôle |
|---|---|
| `js/06m-plateau.js` | `Plateau.Scene` : ciel, sol, arbres, foule, objets (fourgon, tente, table, projecteur, pluie, neige…), voitures du jeu |
| `js/06n-lieux-kart.js` | les lieux : `tilleuls`, `aube`, `maison`, `chezteo`, `vignes`, `plage`, `docks`, `valmont`, `lac`, `gala`, `arena` |
| `js/15zqa-scenes3d.js` | `Scene3D` : personnages (`HIST_LOOK`), objets tenus, plans de caméra, buée, sons, portrait de la radio |
| `js/15zq-histoire.js` | le lecteur appelle `Scene3D.carte()` ; bouton « Passer » ; portraits dessinés gardés si la 3D échoue |
| `js/15-game.js` | `render()` donne tout l'écran à la discussion quand `Scene3D.on` |
| `js/06f-garage.js` | `BoxDecor` prête ses objets (pneu, coffre, cric…) |
| `css/style.css` | texte en bas sur un dégradé (`#hscene.d3`), fondu (`#hsnoir`), `body.sc3` cache le reste |

Une carte de l'histoire peut porter une mise en scène `d: { cam, g, o, v, obj, qui, ev, lieu, avec }`, décrite en tête de
`15zqa-scenes3d.js`. Sans elle, plans et gestes sont choisis seuls. Aucune carte n'en a encore.

## Reprendre, dans l'ordre

1. Remettre la branche à jour sur `main`.
2. Écrire `tools/scenes/planche.js` (modèle : `tools/perso/planche.js` et `tools/harness/lib.js`) : ouvrir le jeu, lancer une scène,
   photographier chaque lieu et chaque plan. `Scene3D.horloge` fige le temps.
3. Corriger ce que les images montrent : cadrage, pieds au sol, mains sur la table, objets tenus, lumière, bord droit des Tilleuls.
4. Nettoyer `06n-lieux-kart.js` : la voiture invisible de `aube`, le panneau vide de `chezteo`, `rimc` à remplacer par
   `rim: 0xe0b030` (jantes dorées de Téo) ; et le pneu posé à y = -9 dans `O.fourgon` (`06m-plateau.js`).
5. Mettre en scène l'acte 1, le prologue, les étapes et le bilan (`15zp-histoire-acte1.js`). Début de `s1` : 6 h du matin, la
   camionnette s'ouvre (lieu `aube`). Le barbecue va dans `chezteo`.
6. Corriger l'histoire (textes français et anglais, `HT(fr, en)`) :
   - « Six manches » (`s1_new`, `pro_c`) alors qu'une saison courte en a cinq : lire `Career.races(c)`. Vérifier aussi `s2` et `s3`.
   - « Le champagne, c'est pour les grands » (`m_pod1`, `13h-recit.js`) est dit à un adulte dans les autres sports.
   - Toutes les étapes de `13h-recit.js` se passent au club de kart avec Sam et Odile, même pour un pilote de GT.
7. Utiliser la table `Profils` (PR 153, déjà sur `main`) pour les gens, à la place de `HIST_LOOK` quand elle suffit.
8. S'accorder avec « Créer son écurie dès le kart » pour le début de carrière et le local.
9. Banc court `scenes`, puis `recit` et `story`, `statique.js`, `graphify update .`, fusion, et vérifier la publication.
10. Lot 16 : les lieux et les gens des autres sports (tableau ci-dessous). Les autres voies utilisent les lieux `garage`, `ovale`,
    `speedway`, `bureau` (`15zt`), `paddock`, `ville`, `port` (`15zv`), `terre` (`15zx`), `stands` (`15zza`). Restent aussi en texte
    plat : `storyChain` (`15b-meta-ui.js`) et la conférence de presse, `showPress` (`15v-career4.js`).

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

## Pièges

- La caméra reste toujours du côté z > 0 : le pilote est à gauche, celui qui parle à droite.
- La première création d'un personnage prend 30 à 80 ms : la faire pendant le fondu.
- `16-main.js` reste le dernier script de `index.html` ; tout nouveau fichier va aussi dans `FILES` de `sw.js`.
