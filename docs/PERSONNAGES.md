# Personnages : un vrai corps, le même partout

Un personnage vu de près sort de `Perso` : visage, cou, mains à cinq doigts, tenue qui plisse, chaussures, cheveux, casque ou casquette. Un enfant de douze ans et un vétéran viennent du même corps, réglé par une fiche.

## S'en servir

```js
Perso.fin(true);                          // matières fines ; false pour la qualité « Bas » (à dire avant make)
if (await Perso.load()) {                 // vrai si le corps est arrivé ; faux : garder les anciennes figures
  const p = Perso.make({ sexe: 'f', age: 16, cheveux: 'queue', chev: 'roux', visage: { rond: 0.4 }, tenue: { type: 'pilote', c1: 0xc8202c, logos: [3, 7] }, coiffe: { type: 'casquette', logo: 3 } });
  await Perso.images();                   // peaux et cheveux dessinés dès la première image
  scene.add(p.root);                      // origine entre les pieds, mètres, regard vers +z
  p.geste('salue'); p.visage({ sourire: 0.7 });
  // à chaque image :  p.update(dt)       // rien ne bouge sans lui (0,03 ms par personnage)
  // à la fin :        p.dispose()
}
```

**Fiche** (tout est facultatif) : `sexe` 'h' ou 'f', `age` (4 à 85), `taille` en mètres, `corpulence` −1 à 1, `muscle` 0 à 1, `epaules`, `ample` (tenue large, 0 à 1), `peau` clair, claire, noir, noire, asie, asief, age, agee (le e final : visage de femme ; après 50 ans la peau claire devient « age » toute seule), `teint` (couleur qui nuance), `oeil` 0 brun, 1 bleu, 2 vert, 3 noir, `cheveux` court, epais, ras, afro, peigne, queue, chignon, long ou '' (chauve), `chev` brun, noir, chatain, blond, roux, gris, blanc ou une couleur, `barbe` 0 à 1, `visage` : rond, carre, fin, joues, nezLarge, nezLong, nezBosse, nezPointe, menton, machoire, bouche, levres, yeux, sourcils, oreilles, pommettes, cou, de −1 à 1. C'est ce que règle l'écran de création du pilote.

**Tenues** (`tenue.type`) : pilote (`motif` 0 à 5), pilote_ouverte (haut ouvert, sous-vêtement), meca, meca_course, polo, tshirt (`motif: 1` rayé), chemise et chemisette (à carreaux, unies avec `motif: 1`), veste (`motif` 1 bicolore, 2 matelassée), costume, salopette. Réglages : `c1`, `c2`, `c3`, `pant` (pantalon), `gants` (couleur), `pieds` (couleur), `chaussure` 'bottine' ou 'godillot', `logos` (numéros de `Marques`), `num`, `nom`, `sale` 0 à 1, `harnais` (couleur des sangles, au volant).

**Coiffes** (une, ou un tableau) : casquette (`c1`, `c2`, `vis`, `logo`, `envers`, `filet`), integral (`c1`, `c2`, `c3`, `motif` 0 à 5, `leve` : visière levée 0 à 1, `visiere` : teinte ; ensuite `p.coiffe.userData.visiere(k)`), ouvert (lunettes d'aviateur), audio, bonnet, chapeau (`cow: false` : bord plat), lunettes (soleil), chantier (casque d'ouvrier). `p.head` accepte tout autre objet, en mètres dans le repère du corps debout.

**Gestes** (`Perso.GESTES`) : repos, ecoute, parle, bras_croises, hanches, mains_dos, poches, salue, applaudit, acclame, poing, leve, tient_devant, ramasse, secoue, arrose, boit, pointe, pouce, victoire, mains_tete, pleure, hausse, main_coeur, priere, telephone, radio, tablette, casque_bras, embrasse, porte, pousse, danse, marche, court, saute, assis, dort, volant, genou, accroupi, accoude, montre, essuie, cornes, filme, pneu. Certains gestes apportent leur objet (gobelet, téléphone, tablette, caméra, pneu) ; `objet: false` le retire. `p.geste(nom, options)` fond depuis le précédent ; `options.plus(pose, p)` retouche la pose (règles en tête de `js/06h-gestes.js`). `p.pose(pose)` pose sans animer.

**Vie** : `p.visage({ sourire, ouvre, haut, fronce, triste, effort, o, clin })` ; `p.parle(1)` puis `p.parle(0)` ; `p.regarde(vecteurDuMonde)`.

**Objets** : `p.tient(objet, 'R')` met un objet dans la main ; à deux mains, `p.geste('leve')` ou `'tient_devant'`, puis `objet.position.copy(p.entre(v))` à chaque image.

## Profils : à chaque sport ses gens

`js/06j-profils.js` donne des fiches prêtes, toujours les mêmes pour un même numéro. Chaque fiche porte aussi `geste` (ce que la personne fait) et, pour l'équipe et l'entourage, `role`.

```js
Profils.pilote('gp', n, { c1, c2, c3, logos, num, nom, age }, { casque: true, leve: 1 });   // un rival ; sans le 4e réglage : tête nue ou casquette
Profils.joueur(carriere, 'kart', { casque: false });                                        // ton pilote : son visage (driver.look) + ses couleurs + l'âge du sport
Profils.equipe('stock', n, { c1, c2, logos });                                              // chef de stand, porteur de pneus…
Profils.autour('kart', n);                                                                  // mère, père, petite sœur, papi…
```

`look.casque` garde le casque du pilote même quand il ne le porte pas : `Coiffes.put` le dessine, pour le poser sur un établi ou le tenir. Le visage et le corps du joueur, réglés à la création de l'écurie, sont dans `carriere.driver.look` ; `Toi.fiche` (`js/13q-toi.js`) les traduit en fiche, et `Profils.joueur` passe par elle : il n'y a qu'un seul visage du joueur. Il se retouche au garage, onglet Pilote, « Visage et corps » (`Game.visageGo`, `js/15zzzo-creation.js`) : la même étape que la création, sans le nom ni l'âge ; rien n'est changé avant ENREGISTRER.

**Accessoires** (`acc`, liste) : minerve, cotes (protège-côtes), gilet (presse), echarpe, cape, badge, medaille, sangles (retenue des bras). Chacun accepte `{ type, c1, c2 }` et épouse la carrure.

## Pilotes : le corps au volant

`js/06k-pilotes.js` assied le même corps dans **toutes** les voitures (ouvertes, fermées, monoplaces, voitures d'époque), en course, au replay, en écran partagé et au garage (vue casque). Rien à appeler : la carrosserie dit où sont le siège, le volant et les pieds, et dessine seulement le casque.

```js
if (Pilotes.prend(L, { hip: [x, y, z], wheel: [x, y, z, rayon, inclinaison], feet: [écart, hauteur, devant], head: HEAD, suit, trim, glove })) helmet(…); else { /* anciennes formes : qualité basse, ou corps pas encore chargé */ }
```

- **Le joueur** : son personnage (`Profils.joueur`), vivant : ses mains suivent le volant, son buste se penche. **Les adversaires** : une pose figée par sport, partagée, un dessin par voiture.
- Réglages facultatifs de la pose : `coude` (vers où ils pointent), `genoux` (écart), `cheville`, `prise`, `tour` (part du braquage que suivent les mains : 0,3 sur un volant plat), `gros` et `epaules` (la carrure la plus forte qui tient dans la caisse), `ferme` (tibias cachés : retirés chez les adversaires).
- **Voitures fermées** (`shell`, `js/05t-stockcar.js`) : la place du casque (`head`) décide de tout. Plus la voiture est basse, plus le pilote et son dossier sont couchés ; sous 0,90 m (prototypes), il est assis sur le plancher. Un caisson cache ses jambes et le volant reste au-dessus des genoux. Rien à régler pour un nouveau modèle ; au besoin `seat`, `reach`, `nez: 1` (nez séparé et relevé) ou `pil: { … }`.
- **Monoplaces** (`driver`, `js/05u-monoplaces.js`) : même règle. La paroi du cockpit s'évase sous le rebord et un tunnel reçoit les jambes.
- Le harnais est peint sur la tenue (`tenue.harnais`, une couleur). Derrière une vitre, un adversaire n'est plus dessiné au-delà de 50 m.
- À partir du niveau Haut pour le joueur, Très haut pour les autres ; dessous, et de loin, les formes simples restent.
- Le casque (`helmet`, `casqueForme`, 15l-ambiance.js) a une vraie forme : visière en retrait, mentonnière, décor aux bords nets.

Régler une pose : `node tools/perso/studio.js dossier --disc=sprint` donne une planche de près et mesure ce qui traverse la tôle (points roses). `node tools/perso/en-course.js` montre la même chose en course, avec le coût. Banc : `node tools/harness/pilotes.js` (tous les modèles et toutes les époques, trois carrures, volant droit et braqué).

**Piège** : `js/06k-pilotes.js` reste juste avant `js/17-pwa.js` dans `index.html` ; il entoure `rebuildCar` et `Game.render`, donc après tous ceux qui les changent.

## Aux stands, au garage et au bord de la piste

Rien à appeler non plus. Les mécaniciens, les gens des garages et les commissaires restent des `Fig` (angles et points tenus) ; c'est la caméra qui décide de leur corps.

- **Près de la caméra** (16 m, niveau Très haut et plus) : `js/06l-proches.js` joue la même pose avec le vrai corps. `Fig.set`, `Fig.hand`, `Fig.at` et `Fig.low` s'utilisent comme avant. Une réserve de douze corps, faite une fois pendant un chargement, sert à tous ; une nouvelle tenue se peint en 1,5 ms, une à la fois. L'arrêt au stand passe avant les garages.
- **Au garage des menus** (`js/06e-mecanos.js`, dès le niveau Moyen) : `Mecanos.habille(m, Mecanos.fiche(sport, 0 à 2, c1, c2, logos))`. Les poses (`kneel`, `stand`, `engineer`, `wheelJob`, `polish`) mènent le corps par les mains, les pieds et le bassin : trop loin de l'objet il se penche, trop près il recule, et le genou d'appui se pose au sol.
- **Qui ?** L'équipe de chaque sport vient de `Profils.E` : combinaison et casque en Grand Prix, polo et jean au kart, chemise à carreaux en late model. `Proches.helm()` dit s'ils portent un casque.
- **Sur la grille** (`docs/GRILLE.md`) : `o.hab` donne la tenue d'une silhouette, `o.loin` lui refuse un vrai corps, `o.fin` limite son détail, `Proches.prepare` peint sa tenue d'avance.
- Banc : `node tools/harness/mecanos.js` (garage, puis arrêt aux stands de loin et de tout près : main sur le pistolet, douille sur l'écrou, personne sous la piste).

## Coût

**Au volant**, mesuré le 29 décembre 2026 en Hyper Max, sans carte graphique (22 voitures) : environ +4 % de triangles et 20 dessins de plus, 0,05 ms de calcul par image, aucun temps de chargement en plus. Un adversaire : 5 400 triangles à moins de 12 m, 1 650 au-delà. Une pose figée pèse 0,35 Mo, et 24 au plus sont gardées.


| Niveau (`p.lod(n)`) | Triangles | Usage |
|---|---|---|
| 0 | 32 000 | visage en gros plan, un à quatre personnages |
| 1 | 13 000 | en pied, scène de dialogue, podium |
| 2 | 4 500 | au-delà de 10 m, sans expression du visage |

Trois à quatre dessins par personnage, plus son ombre (`p.ombre(false)` la coupe). Deux fiches égales partagent leur corps ; une tenue identique partage sa toile. La première création prend 30 à 80 ms, la suivante de même fiche 1 ms : créer pendant un fondu. Une foule reste en `Fig` (06c-figures.js).

## Règles

- Une main se donne par l'objet tenu, jamais par un angle de bras.
- Toujours prévoir `Perso.load()` faux (vieux navigateur, hors réseau au premier lancement).
- Une nouvelle tenue est un dessin de plus dans `PAINT` (js/06i-tenues.js), pas un nouveau corps.
- Juger sur images : `node tools/perso/planche.js sortie.png "[{look:{age:12},geste:'salue'}]"`. Banc : `node tools/harness/perso.js`.

## D'où vient le corps

Forme, peaux, cheveux et chaussures viennent des données de MakeHuman, sous licence CC0 (domaine public, aucun nom à citer), prises dans le paquet npm `ara3d-data` 1.4.0 (données seulement, aucun code). `tools/perso/fabriquer.py` les réduit et fabrique `perso/` : `python3 tools/perso/fabriquer.py <assets du paquet> <paquet meshoptimizer>`. Le jeu n'a besoin ni de l'un ni de l'autre. Le vêtement, sa toile, les coiffes, le squelette simplifié et les gestes sont faits ici.
