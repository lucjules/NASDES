# Audit côté joueur

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


Cet audit ne regarde pas le code en premier. Il regarde **ce que vit le joueur**.

Comment je l'ai fait :
- J'ai joué comme un joueur : clics dans les menus, courses entières, toutes les catégories, plusieurs circuits, de jour, de nuit et sous la pluie, sur ordinateur et sur téléphone.
- Je me suis arrêté à chaque fois que quelque chose gênait, surprenait ou faisait « pas fini ».
- Pour chaque problème, j'ai cherché **pourquoi** il arrive, pour qu'on sache comment le corriger.

Pendant l'audit, rien n'a été modifié dans le jeu. Les images sont dans `docs/audit-joueur/`. Les corrections sont décrites dans la partie 7.

Chaque problème a une importance :
- **Gros** : ça gâche une partie ou ça casse ce que le joueur a choisi ;
- **Moyen** : ça se voit et ça fait « pas fini » ;
- **Petit** : un détail.

---

## 1. Tes exemples : est-ce que je les ai retrouvés ?

Tu m'as donné ces exemples avant que je commence, donc je ne peux pas dire que je les ai trouvés « à l'aveugle ». Je les ai tous vérifiés en jouant et j'ai trouvé leur cause. Les autres problèmes de ce rapport (plus de 50) viennent de mes propres recherches.

| Ton exemple | Retrouvé ? | La cause, en simple |
|---|---|---|
| En course libre, on n'a pas toutes les voitures | Oui (n° 1) | 15 catégories sur 18 sont fermées tant qu'on ne les gagne pas en carrière. |
| Je choisis 30 karts et il n'y en a que 12 | Oui (n° 2) | Chaque catégorie a un nombre maximum caché (karting 12, rallycross 6…). L'écran affiche quand même « 30 voitures ». |
| Je veux choisir ma place de départ | Oui (n° 3) | Le réglage existe, mais il est ignoré dès qu'il y a des qualifications. Si on les passe, on part dernier. |
| Le tour de lancement en karting est nul | Oui (n° 6, 7) | 50 secondes en file indienne à 50 km/h, présentées comme un « drapeau jaune ». En plus, ce temps compte dans ta course. |
| Pas de bouton pour revenir au menu à la fin | Oui (n° 10) | La fin de course propose Replay, Télémétrie, Course rapide et Rejouer, mais pas l'accueil. |
| Saccades des lumières sur les circuits en pente | Oui (n° 25 à 28) | Mâts, taches de lumière et phares sont posés à une hauteur fixe. En montée ou en descente, ils s'enfoncent dans la route ou flottent. |
| En sortant des stands en kart, on sort du terrain et on est téléporté | Oui (n° 13 à 15) | Rien ne guide la sortie. Le jeu « repousse » le kart d'un coup : j'ai mesuré des sauts de 2 m et de 7 m en une seule image. |
| Les karts ont la même boîte, les mêmes feux et la même fumée que les voitures | Oui (n° 17 à 21) | Une seule taille de collision pour tous (4,8 m × 2 m). Les feux stop sont placés pour une voiture. La fumée sort toujours de l'avant. |
| Le moteur du kart est à l'arrière, la taille n'est pas la même | Oui (n° 19, 20) | Le kart n'a pas de moteur dessiné. Il mesure 2,6 m au lieu d'environ 1,8 m et pèse 600 kg au lieu d'environ 170 kg avec le pilote. |
| Les roues ne tournent pas | Oui (n° 22) | Les roues sont collées au reste de la voiture en un seul bloc : elles ne tournent pas et ne braquent pas. |
| L'éditeur, je voulais pouvoir dessiner en 2D | Oui (n° 40) | C'est une liste de lignes avec des boutons + et −. On ne dessine rien à la souris et on ne place aucun objet. |
| De meilleurs graphismes : herbe, terre, arbres | Oui (n° 29 à 33) | L'herbe est un sol plat. Pas de bacs à gravier ni de terre au bord. Le réglage maximum ressemble beaucoup au réglage bas. |

---

## 2. Les 10 problèmes qui gênent le plus un joueur

1. **La course libre est fermée** : 15 catégories sur 18 sont verrouillées (n° 1).
2. **Le jeu ne respecte pas tes choix** : nombre de voitures (n° 2), place de départ (n° 3), pluie (n° 36).
3. **Le départ ressemble à un accident** : drapeau jaune, cadre jaune clignotant, « course neutralisée », menace de pénalité (n° 5, 6).
4. **Le kart se téléporte ou se coince** à la sortie des stands et contre les pneus (n° 13 à 15).
5. **Toutes les voitures se cognent comme des voitures de 4,8 m**, même un kart (n° 17).
6. **Les roues ne tournent pas** (n° 22).
7. **Les lumières bougent mal** en pente et sur les ovales relevés (n° 25 à 28).
8. **La fin de course est incomplète** : pas de bouton menu, écarts faux, seulement 10 pilotes affichés (n° 10 à 12).
9. **Le derby et le drift ne fonctionnent pas comme annoncé** (n° 37, 38).
10. **L'éditeur n'est pas un vrai éditeur** (n° 40).

---

## 3. Le détail, thème par thème

### A. Course rapide (course libre)

**1. Gros — 15 catégories sur 18 sont verrouillées.** (image 01)
- Ce que voit le joueur : Modifieds, Camions, GT, Grand Prix, Hypercars, Rallycross, Drift… sont grisés avec un cadenas. Seuls Karting, Late models et Stock-car sont ouverts, plus les catégories fun.
- Pourquoi : la course rapide utilise les mêmes déblocages que la carrière (par exemple « Titre national en Monoplaces » pour le Grand Prix).
- C'est pareil dans « À deux », « Contre-la-montre » et « Championnat ».
- Bizarre en plus : le **Défi du jour** fait courir en Midgets et le **Défi de la semaine** en Hypercars, deux catégories pourtant verrouillées en course libre.

**2. Gros — Tu choisis 30 voitures, il y en a 12.** (image 02)
- Ce que voit le joueur : l'écran annonce « Karting · 30 voitures », mais en course il n'y a que 12 karts.
- Pourquoi : chaque catégorie a un maximum caché que l'écran ne connaît pas :
  - karting 12 ;
  - midgets 16 ;
  - derby 14 ;
  - tondeuses 12 ;
  - camions monstres 10 ;
  - rallycross 6.

**3. Gros — La place de départ choisie est ignorée.** (image 03)
- Ce que voit le joueur : j'ai choisi « 5e ». Avec les règles « Complet », il y a des qualifications. Quand on clique sur « Passer », on part **12e sur 12**.
- Pourquoi : passer les qualifications place le joueur à une place fixe (la 13e, ramenée à la dernière quand il y a moins de voitures). Le choix du menu est oublié.
- Autre détail : par défaut, on part **dernier** à chaque course rapide.

**4. Petit — Des menus pas clairs.**
- « Adversaires : 22 » compte en fait toutes les voitures, toi compris.
- Les durées « 5 % · 10 % · 25 % » ne disent rien à un joueur.
- Les icônes des ovales se ressemblent toutes.
- L'onglet « Éditeur » passe à la ligne.
- Le titre reste « COURSE RAPIDE » même quand on est dans l'Éditeur, l'Histoire ou le Championnat.
- Le texte du bouton « DÉPART À DEUX » est coupé sur deux lignes.

### B. Départs et tour de lancement

**5. Gros — Le départ lancé est traité comme un drapeau jaune.** (image 05)
- Ce que voit le joueur :
  - « DRAPEAU JAUNE » en haut à droite et un cadre jaune autour de l'écran ;
  - à la radio, « Drapeau jaune, la course est neutralisée » ;
  - parfois, « Dépassement sous drapeau jaune : rends la place à Rossi ! ».
  Tout ça alors que la course n'a pas encore commencé.
- Pourquoi : les tours avant le départ utilisent le même système que la voiture de sécurité après un accident.

**6. Gros — Le tour de lancement en karting est ennuyeux.** (image 04)
- Ce que voit le joueur :
  - 50 secondes en file indienne, à environ 50 km/h ;
  - on ne peut rien faire, sous un « DRAPEAU JAUNE ».
- Ce qui se fait en vrai : en karting, les karts roulent **deux par deux**, assez près, puis accélèrent ensemble à un endroit précis avant la ligne.

**7. Moyen — Le tour de lancement compte dans ton temps de course.**
- Ce que voit le joueur :
  - le chrono tourne pendant le tour de lancement ;
  - le « Tour 1 » ne contient que 10 secondes de vraie course ;
  - le temps final contient 50 secondes de balade.
- Pourquoi : le chrono démarre au début de la procédure, pas au feu vert.

### C. Pendant la course

**8. Moyen — En qualifications, l'écran ment.** (image 17)
- L'écran affiche « COURSE » et « TOUR 1/10 ».
- Tous les autres pilotes sont marqués « ABD » (abandon).
- Pourquoi : pendant ton tour de qualification, les autres sont retirés de la piste, et le tableau les montre comme abandonnés.

**9. Petit — La barre d'aide reste toujours affichée.** « Flèches ou ZQSD · E stands · C caméra… » reste en bas de l'écran toute la course, sur ordinateur.

### D. Fin de course et menus

**10. Gros — Pas de bouton pour revenir au menu.** (image 06)
- À la fin : REPLAY · TÉLÉMÉTRIE · COURSE RAPIDE · REJOUER. Rien pour revenir à l'accueil.
- Dans le menu pause, il n'y a ni « Recommencer » ni « Menu principal ». Seulement « ABANDONNER LA COURSE », qui compte comme un abandon dans tes statistiques, même en course libre.

**11. Moyen — Les écarts du classement final sont faux.** (image 06)
- Exemple réel : 2e à +5,1 s, 3e à +4,0 s, 4e à +4,1 s, 5e à +5,0 s, 6e à +9,2 s.
- Pourquoi : pour les pilotes déjà arrivés, le jeu affiche l'écart **en direct** (ils continuent de rouler) au lieu de l'écart au moment où ils ont passé la ligne.

**12. Petit — Seuls les 10 premiers sont affichés.** Sur 12 karts, le 11e et le 12e n'apparaissent nulle part, sauf si c'est toi.

### E. Stands et sorties de piste (karting surtout)

**13. Gros — À la sortie des stands en kart, le kart est téléporté.** (image 10)
- Ce que j'ai mesuré :
  - en sortant tout droit, le kart est poussé de **2 m sur le côté en une seule image** ;
  - en braquant vers l'intérieur, il saute de **7 m** et se retrouve dans l'herbe.
- Pourquoi :
  - la voie des stands se termine pile au début du virage ;
  - aucune ligne de cônes ou de pneus ne guide vers la piste ;
  - la ligne de pneus intérieure ne commence que 20 m plus loin ;
  - quand le kart dépasse une limite, le jeu le remet de l'autre côté d'un seul coup.

**14. Gros — Le kart reste coincé contre les pneus.**
- Ce que j'ai mesuré : après un choc de face contre le mur de pneus, le kart reste à **0 km/h** pendant plus de 10 secondes, même avec l'accélérateur à fond et le volant braqué pour repartir.
- Pourquoi : la boîte de collision fait 4,8 m de long. Elle ne peut pas tourner sans retoucher les pneus, et les pneus absorbent toute la vitesse.

**15. Moyen — La marche arrière va à 43 km/h,** pour tous les véhicules, même un kart ou une tondeuse.

**16. Moyen — On peut couper directement de la voie des stands vers la piste,** sur toute la longueur. Rien ne sépare les deux.

### F. Les véhicules : taille, poids, roues, feux, fumée

**17. Gros — Tout le monde a la même boîte de collision.**
- Kart, F1, camion monstre, tondeuse : tous se cognent comme une voiture de 4,8 m sur 2 m.
- Conséquences :
  - un kart s'arrête à environ 2 m des pneus, sans les toucher à l'image ;
  - deux karts se touchent alors qu'il y a un vide visible entre eux ;
  - à l'inverse, un camion monstre plus gros que la boîte rentre dans les autres.

**18. Moyen — Le poids n'est pas réaliste.** Le kart pèse 600 kg dans le jeu, contre environ 170 kg en vrai avec le pilote.

**19. Moyen — Le kart n'a pas de moteur.**
- Le modèle a un châssis, des pontons, un siège, un buste et une tête, mais pas de moteur ni d'échappement.
- En vrai, le moteur est sur le côté, derrière le pilote, et c'est ce qui le rend reconnaissable.

**20. Moyen — Le kart est trop long.** 2,6 m au lieu d'environ 1,8 m.

**21. Gros — Les feux stop flottent dans le vide.** (image 11)
- Un seul modèle de feux stop, placé pour une voiture de 4,8 m, sert pour tous les véhicules.
- Sur le kart, la F1, le camion monstre et la tondeuse, les deux barres rouges flottent derrière ou sous le véhicule.

**22. Gros — Les roues ne tournent pas et ne braquent pas.**
- Pour tous les véhicules, les roues font partie du même bloc que la carrosserie.
- Le véhicule glisse sur la piste, roues figées. Ça se voit beaucoup sur les karts, les monoplaces et les camions monstres, dont les roues sont grandes et visibles.

**23. Moyen — La fumée et le feu sortent toujours de l'avant.**
- Une voiture abîmée fume et prend feu à 1,7 m devant son centre et à 0,9 m de haut.
- C'est juste pour un stock-car (moteur à l'avant), mais faux pour tous les véhicules à moteur arrière : kart, F1, monoplaces, Hypercars, Endurance, midgets, sprint cars, tondeuses.
- Les messages de casse sont aussi les mêmes pour tout le monde (« LAME AVANT PERDUE » sur un kart).

**24. Moyen — La vue cockpit est vide.** (image 12)
- La caméra est à hauteur de tête, mais on ne voit ni volant, ni mains, ni tableau de bord, ni le nez de la voiture.
- Pour un kart ou une F1, c'est la vue qui devrait donner le plus de sensations.

### G. Graphismes : lumières, ombres, décor

**25. Gros — Les mâts d'éclairage ne suivent pas le relief.** (image 08)
- Mâts, lampes et taches de lumière au sol sont posés à une **hauteur fixe**.
- Sur les circuits avec du relief, comme le Col (jusqu'à 37 m de dénivelé), la Forêt, le Viaduc ou le Vallon :
  - des mâts sont enterrés ou flottent ;
  - les taches de lumière sont cachées sous la route ou flottent au-dessus.
- Les mâts restent visibles de jour.

**26. Gros — La nuit, les phares « clignotent » en pente.** (image 07)
- Dans une même montée, sur six images de suite, la route devient d'un coup toute blanche, puis plus du tout éclairée.
- Pourquoi : le faisceau des phares est une forme plate, posée à plat et tournée seulement à gauche ou à droite. En montée, elle rentre dans la route. En descente, elle flotte. Le projecteur de ta voiture vise un point à hauteur fixe : en montée, il éclaire le sol de trop près ; en descente, il éclaire le vide.

**27. Moyen — Sur les ovales relevés, la lumière est coupée net.**
- Sur le Super-ovale géant de nuit (virages relevés à 16°), les taches de lumière éclairent le bas de la piste et s'arrêtent net en ligne droite là où la piste monte.

**28. Moyen — Les ombres tremblent.**
- La zone des ombres suit ta voiture en continu, sans se caler sur une grille.
- Résultat habituel : les bords des ombres « grouillent » pendant qu'on roule.

**29. Moyen — Le décor est pauvre.** (image 14)
- L'herbe est un sol vert plat, sans relief ni brins.
- Pas de terre ni de gravier au bord des virages (bacs à gravier).
- Les tribunes sont des blocs de couleur immobiles.
- Les montagnes sont des pyramides.
- La plupart des circuits ont le même stade et les mêmes murs.

**30. Moyen — « Hyper Max » ressemble à « Bas ».** (image 14) Entre le réglage bas et le plus haut, il y a seulement un peu plus d'arbres et une image plus nette. Rien qui justifie de choisir le réglage maximum.

**31. Petit — Les panneaux publicitaires sont à l'envers vus de derrière.** (image 09) « NITROX » se lit « XORTIN ».

**32. Petit — De grandes plaques plates ne suivent pas le relief.** Sur le Col, une grande dalle grise flotte à côté de la piste. (image 09)

**33. Moyen — Des circuits ne ressemblent pas à leur catégorie.**
- Le Rallycross Park est presque entièrement en asphalte, avec juste une petite tache de terre.
- Le circuit de la Formule électrique ressemble à un stade, pas à une ville.

**34. Petit — La nuit n'est pas assez sombre.** Sur le Col de nuit, l'herbe et les montagnes sont éclairées presque comme en plein jour, juste teintées en bleu.

**35. Petit — La piste affiche 30 °C la nuit et sous la pluie.**

### H. Météo et catégories spéciales

**36. Moyen — Tu choisis « Pluie », la course part au sec.** Il faut environ 30 secondes avant les premières gouttes.

**37. Gros — Le derby n'est pas un derby.** (image 16)
- Il est annoncé ainsi : « Dégâts doublés, le dernier qui roule gagne ».
- En réalité, c'est une course de 5 tours. Les adversaires roulent proprement à 160 km/h sans chercher à se percuter.
- Après 2 minutes, **aucune** voiture n'était détruite.

**38. Gros — En drift, les adversaires ne driftent pas.**
- Leurs points sont un **nombre tiré au hasard à la fin**.
- Pendant l'épreuve, le tableau montre les positions de course, pas les points.
- 22 voitures roulent ensemble. En vrai, le drift se juge seul ou à deux.

**39. Moyen — La finale d'endurance promet « du soleil couchant à la nuit »,** mais le ciel ne change jamais pendant une course.

### I. Éditeur de circuits

**40. Gros — Ce n'est pas un éditeur où l'on dessine.** (image 15)
- On empile des lignes : « Ligne droite 220 m », « Virage à gauche 90° 60 m ». On règle chaque nombre avec « « − + » ».
- Il manque :
  - on ne peut pas dessiner le tracé à la souris ou au doigt ;
  - on ne peut pas déplacer un virage en le tirant ;
  - on ne peut pas placer d'objets (tribunes, arbres, pneus, panneaux, stands) avec l'angle qu'on veut ;
  - on ne peut pas choisir la pente ou le relèvement virage par virage ;
  - on ne peut pas choisir de quel côté sont les stands.
- La fin du tracé est ajoutée automatiquement (en pointillé). On ne la contrôle pas.
- L'aperçu est petit, et on ne peut pas cliquer dessus.
- Le bouton « Supprimer » est coupé en bas de l'écran.
- L'éditeur est rangé dans « Course rapide », alors que l'accueil a sa propre porte « Éditeur ».

### J. Carrière et autres écrans

**41. Petit — Le sous-titre de l'accueil est dépassé.** « Course sur ovale · arcade et simulation », alors que le jeu a aussi du karting, de la F1, du rallycross, du drift…

**42. Petit — Indications de clavier inutiles.**
- L'accueil affiche « Entrée : reprendre la carrière » même quand il n'y a aucune carrière.
- Ces indications de clavier s'affichent aussi sur téléphone.

**43. Moyen — Le premier écran de carrière est très chargé.** (Prochaine course)
- On y trouve : conférence de presse, week-end en 5 étapes, choix des gommes, contrats, rival, aides, caméra.
- Et la première course a lieu sur le Super-ovale géant de 4,6 km, pas sur un petit circuit pour apprendre.

**44. Petit — La monnaie est le dollar ($)** dans un jeu en français.

### K. Téléphone

**45. Moyen — En course sur téléphone, les commandes cachent une grande partie de la piste.** Le volant, les pédales et le bouton STANDS couvrent environ un tiers de l'écran. Le premier écran s'affiche aussi en vertical, alors que le jeu se joue à l'horizontale.

---

## 4. Ce qui manque et qui plairait aux joueurs

Ce ne sont pas des erreurs. Ce sont des choses que les joueurs de jeux de course attendent souvent :

- **Course libre totalement ouverte** : tout débloqué pour s'amuser, avec la carrière comme mode « sérieux ».
- **Roues qui tournent et braquent**, suspensions qui bougent.
- **Traces de pneus** sur la piste. Aujourd'hui, les glissades ne laissent qu'un son.
- **Flammes d'échappement** au lever de pied.
- **Podium à l'arrivée** : les trois premiers sur la boîte, une petite caméra, des confettis.
- **Herbe en 3D, gravier et terre au bord des virages**, plus d'arbres (simples mais nombreux), des spectateurs qui bougent. Tout ça au moins en « Hyper ».
- **Nuit qui tombe pendant les courses d'endurance**, pluie qui arrive ou s'arrête pendant la course.
- **Classements en ligne** pour le contre-la-montre et le défi du jour.
- **Un vrai éditeur 2D** : dessiner au doigt ou à la souris, placer et faire tourner des objets.
- **Un vrai derby** (arène, adversaires qui foncent) et **un vrai drift** (jugé seul ou à deux).
- **Vue cockpit** avec volant, mains et tableau de bord.
- **Sons enregistrés** : aujourd'hui, tous les moteurs sont fabriqués par le jeu, ce qui donne souvent un son « électronique ».

---

## 5. Ce que je n'ai pas pu vérifier

- **La fluidité réelle** : mes tests tournent sans carte graphique, donc je ne peux pas mesurer les saccades d'images sur un vrai PC. Les problèmes de lumière ci-dessus sont des problèmes d'image et de position, pas de vitesse.
- **Le son à l'oreille** : je n'entends pas. J'ai seulement vérifié que chaque catégorie a son propre son de moteur.
- **Le ressenti au volant ou au doigt** : j'ai fait conduire le jeu par l'ordinateur et je l'ai observé. Le « plaisir de conduite » doit être confirmé par toi.

---

## 6. Ordre proposé pour corriger

1. **Course libre** : tout ouvert, nombre de voitures et place de départ respectés, bouton « Menu » et « Recommencer », écarts justes (n° 1 à 4, 10 à 12).
2. **Départs** : départ lancé sans drapeau jaune, vrai départ karting à deux de front, chrono au feu vert (n° 5 à 7).
3. **Sortie des stands et collisions** : bordures de sortie, plus de téléport, une taille de collision par véhicule, ne plus rester coincé (n° 13 à 17).
4. **Véhicules** : roues qui tournent, feux stop, fumée et moteur au bon endroit, kart à la bonne taille (n° 18 à 24).
5. **Lumières et décor** : lumières qui suivent le relief, ombres stables, herbe, gravier, arbres (n° 25 à 35).
6. **Derby, drift, météo, endurance** (n° 36 à 39).
7. **Nouvel éditeur 2D** (n° 40). C'est le plus gros chantier.
8. **Petits détails des menus** (n° 41 à 45).

---

## 7. Ce qui a été corrigé

Les 45 problèmes ont été corrigés dans l'ordre de la partie 6. Les idées de la partie 4 ont été faites aussi, sauf deux (voir plus bas). Les images « après » sont dans `docs/audit-joueur/apres/`.

### Lot 1 — Course libre (n° 1 à 4, 10 à 12, 15, 17 à 21)

| N° | Avant | Maintenant |
|---|---|---|
| 1 | 15 catégories sur 18 fermées | Toutes les catégories sont jouables en course rapide. La carrière reste le mode « sérieux ». |
| 2 | 30 voitures annoncées, 12 en piste | Le nombre affiché est le vrai, « toi compris », avec le maximum de la catégorie. Jusqu'à 30 karts. |
| 3 | Place de départ oubliée | Si tu passes les qualifications, tu pars à la place choisie. |
| 4 | Menus pas clairs | « Nombre de voitures (toi compris) », durées en minutes, le titre suit l'onglet, l'éditeur a sa propre porte. |
| 10 | Pas de bouton « Menu » | Bouton MENU à l'arrivée, RECOMMENCER et MENU PRINCIPAL dans la pause. |
| 11, 12 | Écarts faux, 10 premiers seulement | Écarts calculés avec la vraie vitesse au tour ; tout le classement s'affiche. |
| 15 | Marche arrière à 43 km/h pour tous | Chaque véhicule a la sienne (un kart recule à peine). |
| 17 à 21 | Même taille et même poids pour tous, kart sans moteur et trop long, feux stop dans le vide | Taille et poids réels par véhicule (kart 1,85 m, 170 kg), nouveau kart avec son moteur, feux stop propres à chaque silhouette. |

### Lot 2 — Départs (n° 5 à 9)

| N° | Avant | Maintenant |
|---|---|---|
| 5 | Le départ lancé était traité comme un drapeau jaune | Bandeau « TOUR DE LANCEMENT », ni cadre jaune ni radio d'accident. |
| 6 | Lancement karting long et en file | Deux par deux, environ 20 s, « DÉPART DANS … m ». |
| 7 | Le lancement comptait dans le temps | Le chrono part au feu vert. |
| 8 | Écran des qualifs trompeur | « QUALIFICATIONS », tour de lancement puis tour chronométré. |
| 9 | Barre d'aide toujours là | Elle s'efface après 15 s ; touche H pour la revoir. |

![Départ karting](audit-joueur/apres/depart-kart.jpg)

### Lot 3 — Stands et sorties de piste (n° 13, 14, 16)

- Sortie des stands en pente douce : plus de mur en travers, plus de téléport.
- Une rangée de pneus (ou de bottes de paille, ou un muret) sépare la voie des stands de la piste.
- Contre une protection, la voiture peut pivoter, et un conseil s'affiche pour reculer.

![Sortie des stands en kart](audit-joueur/apres/stands-kart-exit.jpg)

### Lot 4 — Véhicules (n° 22 à 24)

- Les roues tournent et les roues avant braquent.
- La fumée et le feu sortent du moteur, à l'avant, à l'arrière ou à côté du pilote.
- Vue cockpit : volant qui tourne, gants, bras, tableau de bord.

![Cockpit](audit-joueur/apres/cockpit-gp.jpg)

### Lot 5 — Lumières et décor (n° 25 à 36)

- Mâts posés au sol, taches de lumière et phares qui suivent les pentes et les virages relevés. Nuit plus sombre.
- Ombres stables. Herbe avec des brins, bacs à gravier, montagnes enneigées, spectateurs qui bougent.
- « Hyper Max » se voit vraiment : herbe en 3D au vent, drapeaux, flashs dans la foule.
- Panneaux : dos gris. Plus de tribune coincée au Col. Rallycross en terre, ville avec trottoirs.
- Piste plus fraîche la nuit et sous la pluie. « Pluie » : il pleut dès le départ.

![Nuit en relief](audit-joueur/apres/nuit-relief-et-ovale.jpg)
![Bas contre Hyper Max](audit-joueur/apres/herbe-bas-contre-hyper-max.jpg)

### Lot 6 — Derby, drift, endurance (n° 37 à 39)

- Derby : arène, 3 minutes au plus, les adversaires foncent sur les autres ; le dernier qui roule gagne.
- Drift : l'adversaire glisse vraiment et marque ses points en direct ; arrivée en points.
- Endurance : le soleil se couche et la nuit tombe avant l'arrivée.

![Derby](audit-joueur/apres/derby-melee.jpg)
![Drift](audit-joueur/apres/drift-tandem.jpg)

### Lot 7 — Nouvel éditeur 2D (n° 40)

- On dessine la boucle à la souris ou au doigt. Elle devient des points qu'on tire pour les déplacer.
- Pour chaque virage : rayon, relèvement et hauteur.
- Objets à poser et à faire tourner : tribunes, arbres, murs de pneus, panneaux, bâtiments. Ils sont construits en 3D.
- On choisit la ligne droite des stands et leur côté (intérieur ou extérieur). Tribunes automatiques : oui ou non.
- Zoom à la molette, aux boutons ou à deux doigts. Annuler. Code de partage. Les anciens circuits sont convertis.
- Pendant un essai, la pause propose « Retour à l'éditeur ».

![Dessin et points](audit-joueur/apres/editeur-dessin-et-points.jpg)
![Objets et résultat en 3D](audit-joueur/apres/editeur-objets-et-3d.jpg)
![Stands à l'extérieur](audit-joueur/apres/editeur-stands-exterieur.jpg)

### Lot 8 — Menus et téléphone (n° 41 à 45)

- Accueil : nouveau sous-titre. L'indication clavier dit « nouvelle carrière » s'il n'y en a pas, et disparaît sur écran tactile.
- Carrière : la première course se fait sur un circuit court et simple. Une carte « Ta première course » explique quoi faire. Pas de conférence de presse avant. Les options de course sont repliées.
- L'euro remplace le dollar : « 12 500 € ».
- Téléphone : volant et pédales plus compacts. En vertical, un message demande de tourner le téléphone et la course se met en pause.

![Première course](audit-joueur/apres/carriere-premiere-course.jpg)
![Commandes avant / après](audit-joueur/apres/telephone-commandes-avant-apres.jpg)

### Lot 9 — Idées de la partie 4

- Traces de pneus quand les roues arrière glissent (et en drift).
- Flammes d'échappement au lever de pied, avec de petites détonations.
- Podium à l'arrivée : les trois premiers sur la boîte, caméra qui tourne, confettis.

![Podium](audit-joueur/apres/podium.jpg)
![Traces et flammes](audit-joueur/apres/traces-de-pneus-et-flammes.jpg)

### Ce qui n'a pas été fait, et pourquoi

- **Classements en ligne** : il faudrait un serveur pour garder les temps de tous les joueurs. Le jeu fonctionne sans serveur et hors ligne. À la place, on peut déjà s'échanger des codes : fantômes du contre-la-montre et circuits.
- **Sons enregistrés** : il faudrait des enregistrements de vrais moteurs, avec le droit de les utiliser. Je ne peux ni enregistrer ni écouter. Les moteurs restent fabriqués par le jeu, chacun avec son propre son.

### Vérification

- Les 21 catégories ont été courues jusqu'au drapeau à damier, conduites par l'ordinateur : arrivée, podium et résultats, sans erreur.
- Contre-la-montre, défi du jour, carrière, éditeur (dessin, essai, retour), téléphone en vertical et en horizontal.
- Tout le jeu a été parcouru en anglais : les nouveaux textes sont traduits.
