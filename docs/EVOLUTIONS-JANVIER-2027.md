# Ce qui a évolué, et ce qui était buggé

État au 1er janvier 2027, au soir. Du 27 décembre au 1er janvier, le jeu a reçu deux vagues de nouveautés. Le 27 décembre, puis sur l'autre compte, Claude a ajouté du contenu : salles, épreuves, scènes, local. Muse a ensuite changé les règles, l'argent, l'écran partagé et les modes. **C'est dans la vague de Muse que se trouvent presque tous les gros bugs.** Ceux que nous avons trouvés sont réparés et en ligne, sauf la courte liste « Ce qui reste ».

Comment lire l'état :

- **Réparé** : le bug existait, il est corrigé et en ligne.
- **Rien trouvé** : aucun bug vu pendant nos essais. Cela ne prouve pas qu'il n'y en a aucun.
- **Reste** : pas encore bon, ou pas encore essayé.

Les envois 210 à 216 sont attribués à Muse. Le 210 le dit lui-même. Pour les autres, c'est déduit du style et de l'absence de signature Claude.

## 1. Ce que Muse a changé (31 décembre et 1er janvier)

### Départs, stands et règles

| Ce qui a évolué | Ce qui était buggé | État |
| --- | --- | --- |
| Tour de formation au départ, lancement plus long sur les ovales | En stock-car, tout le peloton allait aux stands avant le départ : tu passais de 20e à 1er sans rien faire. Le lancement durait 95 s sur petit ovale, plus de 2 min en monoplace d'ovale. En Indy, avec le tour de formation, le drapeau vert arrivait très en retard. | Réparé |
| Arrêt obligatoire aux stands | Il s'appliquait même à une course de 5 minutes : 25 s de pénalité surprise. En GT, sauter l'arrêt faisait gagner du temps. | Réparé : à partir de 9 minutes en course rapide |
| Changement de pilote en endurance | Ton coéquipier prenait le volant deux fois en 7 minutes de course. | Réparé : courses de 20 minutes et plus |
| Écran « Avant la course » revu, voiture bloquée tant qu'il est ouvert | La touche Entrée ne lançait plus la course. L'écran des pneus s'ouvrait même sans rien à choisir. | Réparé |
| Pneus avant et arrière séparés (chaleur et usure) | La chaleur et l'usure passaient d'une course à l'autre. La pression et le carrossage ne jouaient presque plus. | Réparé |
| Météo moins prévisible, piste qui sèche peu à peu | Des adversaires restaient en pneus lisses sous la pluie. La radio annonçait la pluie alors qu'il pleuvait déjà. | Réparé |
| Neutralisation plus réaliste, pénalités en places, drapeau bleu plus strict | Des « dépassement sous neutralisation » s'affichaient pendant le lancement. | Réparé |
| Plus de voitures : 36 en stock-car et en camions, 30 en GT, 27 en Indy | Sur les grilles pleines, des voitures n'avaient personne autour d'elles. | Réparé ; fluidité à essayer sur un vrai téléphone |

### Qualifications

| Ce qui a évolué | Ce qui était buggé | État |
| --- | --- | --- |
| Tu sors du stand et tu y rentres en conduisant | Le tour de sortie comptait comme un temps : des adversaires avaient 91 s au lieu de 44 s en Grand Prix, 59 s au lieu de 27 s en kart. | Réparé |
| Usure, essence, météo et casse vivent pendant la séance | L'usure restait affichée à 0 % : c'est le bug que tu avais signalé, Muse l'a réparé. | Réparé par Muse |
| Séances plus courtes ou en durée réelle | Les poids lourds avaient 35 minutes de séance. Passer les qualifications usait tes pneus de 30 %. | Réparé |
| Choix des pneus dans le garage | Des boutons vides dans le garage. | Réparé |
| Essais libres avant les qualifications | Ils étaient revenus alors que tu n'en voulais plus. | Réparé : éteints par défaut, à rallumer dans les réglages |

### Carrière et argent

| Ce qui a évolué | Ce qui était buggé | État |
| --- | --- | --- |
| Limite aux améliorations trop fortes | **Le plus gros bug en carrière.** En Grand Prix, ta voiture seule perdait 11 % de vitesse de pointe et 21 % d'adhérence. | Réparé |
| Prix, primes, sponsors et dettes rééquilibrés ; faillite possible | Rien trouvé dans nos essais courts. | Reste : à juger sur plusieurs saisons |
| Un seul compteur de fans, contrats à négocier, rival qui reste | Rien trouvé. | Rien trouvé |
| Manches qualificatives et demi-finales que tu conduis | Le bandeau « Manches qualificatives » s'affichait pendant les qualifications. | Réparé |
| Trophées et médailles plus stricts | Le titre d'une ancienne carrière portait la mauvaise division. | Réparé |

### Modes amusants

| Ce qui a évolué | Ce qui était buggé | État |
| --- | --- | --- |
| **Drift** : duel à deux, l'un mène et l'autre chasse, note sur 100, tableau de 16, manche en plus si c'est serré | Le tour simulé attendait un partenaire absent, donc la grille était fausse. Titres faux, cérémonie entre deux manches, notes des juges en désaccord. « Place de départ » ne servait à rien. | Réparé |
| **Monster trucks** : tremplins, saltos, donuts, note des juges | Dans les replays et le retour en arrière, le camion restait collé au sol. | Réparé |
| **Derby** : moins de temps pour rester caché, prix du plus agressif | L'écran montrait des tours et des écarts en secondes, et signalait de faux départs. | Réparé |
| **Kart fun** : objets selon ta place, coupe de 4 courses | L'écran disait d'appuyer sur X pour lancer un objet, même au clavier ou au doigt. | Réparé |
| Championnat sur mesure jusqu'à 24 manches, contre-la-montre de 3 à 25 tours | Rien trouvé. | Rien trouvé |

### Écran partagé et téléphone

| Ce qui a évolué | Ce qui était buggé | État |
| --- | --- | --- |
| Écran partagé à 2, 3 ou 4 : chacun a ses pneus, ses arrêts et sa fin de course | Avant Muse, si le joueur 1 tombait en panne, tout le monde s'arrêtait. Muse l'a réparé. Ensuite, le drapeau couvrait le bouton STAND. | Réparé |
| Commandes tactiles pour plusieurs joueurs | À deux sur un très petit téléphone, les messages couvraient le rétroviseur et les boutons. | Réparé ; à essayer sur un vrai téléphone |
| Écran de course revu sur téléphone | La carte passait sous la pédale GAZ. Le rétroviseur était trop grand. Ta ligne passait sous le bouton « Passer ». | Réparé |

### En ligne, comptes et réglages

| Ce qui a évolué | Ce qui était buggé | État |
| --- | --- | --- |
| Réglages de départ plus doux pour un débutant | **36 réglages perdus** : un nouveau joueur n'avait plus de son, plus de vibrations, et la caméra restait figée. | Réparé |
| Qualifications en ligne | Quand l'hôte rentrait au menu en pleine course, ses amis restaient seuls en piste. | Réparé ; à essayer à deux vraies machines |
| Tes circuits créés jouables en ligne | Ils n'apparaissaient pas dans le menu. En plus, les salles de kart avaient disparu du choix. | Réparé |
| Chat filtré, blocage, signalement, mode invisible, page Vie privée | Rien trouvé. | Rien trouvé |
| Sauvegarde mieux protégée, envoi automatique à activer toi-même | Sur un deuxième appareil, rien ne disait que l'envoi automatique y était coupé. | Réparé : le jeu te prévient |
| Signaler un bug en pleine course (touche F9) | Le bouton restait en français dans le jeu en anglais. | Réparé |
| Bandeau « nouvelle version » | La page se rechargeait toute seule. | Réparé par Muse |
| Jeu en anglais complété | Une vingtaine de textes manquaient encore, dont ceux du drift. | Réparé pour ceux trouvés |

## 2. Ce que Claude a ajouté (du 27 au 30 décembre)

Le 30 décembre, tous les tests passaient. Les bugs ci-dessous ont presque tous été corrigés pendant ce travail, avant l'arrivée de Muse.

| Ce qui a évolué | Ce qui était buggé | État |
| --- | --- | --- |
| **Créer ton écurie** en huit étapes, départ en kart, moteur et châssis au choix | Les voitures des adversaires devenaient plus fragiles à chaque course. | Réparé |
| **Ton local** : de la camionnette au siège, tu le visites et il grandit | Rien trouvé. | Rien trouvé |
| **Dix épreuves sur invitation** : 24 Heures, glace, derby d'hiver, tondeuses, montée, duel… | « Tour NaN/NaN » au Trophée des Glaces : la course ne finissait jamais. | Réparé |
| **Six salles de kart**, dont deux à étages, avec soirées | Les soirées restaient bloquées après la première manche. Un accueil était tout noir, un autre tout blanc la nuit. | Réparé |
| **Scènes en 3D** pour les 25 sports : discussions, interviews, conférences | Image noire au premier lancement. Ensuite, la caméra filmait ta nuque quand tu répondais. | Réparé |
| **Arrivées et podiums** propres à chaque sport | Deux pilotes de kart portaient le même nom. | Réparé |
| Grille et garage de qualifications avec de vraies personnes | Des mécaniciens traversaient la voiture. Des commissaires flottaient, jusqu'à 18 m au-dessus du vide. | Réparé |
| Vrais corps pour les pilotes et les mécaniciens, visage à retoucher | Après un gros choc, le pilote se retrouvait debout à côté de son siège. | Réparé |
| Sept vues de conduite, réglables | La caméra traversait les plafonds et les ponts. Le classement cachait la route. | Réparé |
| Aides séparées, retour de force du volant, bruit du vent | Rien trouvé. | Reste : à essayer sur un vrai volant |
| Replays gardés après fermeture, mode photo complet | Le ciel du replay n'était pas celui de la course. La photo coupait la voiture. | Réparé |
| Arbres en volume, herbe, piste, lumière de nuit | Arbres qui tournaient avec toi. La nuit, la piste devenait couleur sable. Voitures noires et carrés noirs. | Réparé |
| Écran « Avant la course », pneus pluie et intermédiaires | Un arrêt sous la pluie pouvait te remettre des pneus lisses. | Réparé |
| Un seul nom par chose (points, pièces, confiance), bilan animé après la course | Le bilan affichait « +1 » en confiance après une perte de 12. | Réparé |

## 3. Ce qui reste

**Les deux bugs connus le 1er janvier sont réparés** (nuit du 1er au 2 janvier 2027)

- Un pilote fâché ferme la porte deux fois plus souvent, et seulement à l'approche d'un freinage. Avant, il quittait sa ligne pour rien et se faisait passer plus vite qu'un pilote calme.
- En ligne, quand l'hôte ou un ami ne donne plus de nouvelles, l'IA conduit sa voiture au bout d'une seconde environ. Si la liaison revient, chacun reprend la sienne. Essayé à trois joueurs, sur une seule machine.

**Autres bugs trouvés et réparés la même nuit**

- L'option « Qualifications » d'un salon ne s'enregistrait plus : elle était avalée par un commentaire.
- Courir sur le circuit créé par un ami te marquait comme tricheur : plus aucun record envoyé jusqu'au rechargement.
- Sous drapeau jaune, le peloton restait coincé derrière une voiture arrêtée en pleine piste.
- Petit téléphone avec le grand affichage en Grand Prix : le bouton Pause disparaissait.
- Une épreuve sur invitation te coûtait 3 % de forme sans le dire. C'est maintenant écrit dans le résultat.

**Pas encore essayé pour de vrai**

- Un vrai téléphone, une vraie manette, un vrai volant.
- Une partie en ligne entre deux vraies machines.
- Plusieurs saisons de carrière avec la nouvelle économie.
- Une course entière en Hyper Max.

**À faire de ton côté, pour l'en ligne**

D'après les notes du projet, deux fichiers préparés par Muse ne sont pas encore appliqués dans la base de données en ligne : l'envoi des rapports de bug (`ovalia-7-reports.sql`) et les médailles de la semaine (`ovalia-8-medailles-semaine.sql`). Sans le premier, tes rapports de bug restent sur l'appareil. Nous n'avons pas vérifié directement dans la base.

Le passage complet de tous les tests sur GitHub n'est pas encore terminé.

## D'où viennent ces informations

- Ajouts de Claude : envois 147 à 209. Ajouts de Muse : envois [210](https://github.com/lucjules/nasdes/pull/210) à [216](https://github.com/lucjules/nasdes/pull/216).
- Réparations : envois [217](https://github.com/lucjules/nasdes/pull/217) à [225](https://github.com/lucjules/nasdes/pull/225), puis [227](https://github.com/lucjules/nasdes/pull/227).
