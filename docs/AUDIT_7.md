# Septième audit : tous les petits détails, vérifiés puis corrigés

> **Document historique (bannière ajoutée le 1er janvier 2027).** Il décrit l'état du jeu à son époque ; les chiffres, promesses et « reste à faire » peuvent être périmés. État actuel : [`ETAT.md`](ETAT.md) et encadré en tête du README. Index : [`HISTORIQUE.md`](HISTORIQUE.md).


Tu m'as dit que je n'étais pas encore allé assez dans les détails. Tu m'as donné des exemples :

- le numéro d'une voiture cabossée qui reste figé et flotte au lieu d'être peint sur la coque ;
- les voitures abîmées qui n'apparaissent pas sur le podium (on ne voit que des petits points) ;
- pas de secteur en drapeau jaune ni de commissaires pour balayer les débris ;
- les boutons + et − du plan d'arrêt dans la pause qui ne marchent pas ;
- 2 à 3 secondes d'attente sans rien à l'écran quand tu appuies sur Jouer en Hyper Max ;
- une option pour ne pas être bloqué par le feu rouge, avec une pénalité en cas de faux départ ;
- une aide pour que personne ne double sous voiture de sécurité.

Et surtout, tu m'as demandé de ne pas m'arrêter à ces exemples : **une vérification totale, encore plus précise, partout**.

Voici ce que j'ai fait :

- pour chacun de tes exemples, j'ai cherché **la vraie cause**, je l'ai corrigée et j'ai **mesuré** le résultat ;
- un robot a **cliqué les 433 boutons et réglages** de tous les écrans, en français et en anglais. Ensuite, j'ai cliqué un par un les 24 boutons des réglages de la voiture, en usage normal, sur PC et sur téléphone ;
- j'ai **regardé les courses en images** : toutes les caméras, le replay, la nuit et la pluie, les dégâts, les stands, le podium ;
- j'ai **conduit au clavier** : départ, marche arrière, limiteur, vitesse dans la voie des stands, touche R ;
- j'ai **corrigé tout ce que j'ai trouvé**, et revérifié chaque correction en course ;
- à la fin, j'ai **rejoué toutes les catégories sur tous leurs circuits** pour vérifier que je n'avais rien cassé (partie 6).

Ce que je n'ai pas corrigé est dans la partie 7, avec la raison.

---

## 1. En bref

| Problème | Avant | Après |
|---|---|---|
| Numéro et logos d'une voiture cabossée | décollés de la coque jusqu'à **0,26 m** (numéro) et **0,58 m** (logo) | **0,08 m** au plus : ils suivent la tôle |
| Voitures abîmées sur le podium | invisibles (seuls le numéro et les logos flottaient) | **visibles**, avec leurs dégâts |
| Débris sur la piste | restaient, ou disparaissaient tout seuls | **secteur en jaune local** (règles complètes) et **commissaires qui balaient vers le bord** : piste dégagée en **28 à 42 s** |
| Plan d'arrêt dans la pause : + et − | semblaient ne rien faire (réservoir plein, rien ne le disait) | réservoir affiché, place restante, boutons en butée grisés, **modifiable pendant l'arrêt** |
| Attente après Jouer en Hyper Max | écran figé sur le menu pendant **2 à 3 s** | **écran de chargement** dès l'appui (circuit, catégorie, astuce) ; les feux attendent que la course soit affichée |
| Feux rouges au départ arrêté | voiture bloquée | option **feux libres** : faux départ = **passage par les stands** |
| Dépassements sous voiture de sécurité | **46, 35, 54 et 13** places échangées sur 4 courses | **0, 0, 0 et 0** |
| Dépassements entre IA sous jaune local | **6** sur 6 circuits, **38** contacts dans le secteur | **0**, et **2** contacts |
| Règle du jaune pour toi | « rends la place ! » en roulant côte à côte ; sortir du secteur effaçait la pénalité | 5 m d'avance pour compter un dépassement ; la place reste à rendre après le secteur |
| Caméra TV et replay : voiture filmée cachée | **16 %, 49 %, 8 %, 8 % et 8 %** du temps (5 circuits) | **1 %, 3 %, 1 %, 0 % et 2 %** |
| Touche R (replacer la voiture) dans le trafic | percutée par le peloton : jusqu'à **100 % de dégâts** ; sortait la voiture des stands en plein arrêt | **0 choc sur 24 essais** ; refusée dans la voie des stands |
| Commissaires et voitures sans drapeau | une voiture lancée passait à **0,57 m** d'un commissaire | **2,5 m** au plus près |

---

## 2. Tes exemples, un par un

### 2.1 Le numéro qui flotte sur une voiture cabossée

**Ce que tu voyais.** Quand une voiture est abîmée, son numéro reste plat et immobile. Selon l'endroit, il flotte au-dessus de la tôle enfoncée ou s'enfonce dedans.

**La cause.** Le numéro, les logos des sponsors et les autocollants sont des calques posés sur la carrosserie. Chaque calque n'avait que 4 coins. Quand un choc enfonce la tôle, la carrosserie se déforme, mais les calques ne bougeaient pas : ils n'étaient pas « peints » dessus.

**La correction** (`js/05-car.js`) :

- chaque calque est découpé en une grille de 4 × 4 carreaux (25 points au lieu de 4) ;
- chaque point est accroché aux 4 points de carrosserie les plus proches et suit leur déformation ;
- après une réparation aux stands, tout revient en place.

Le placement du numéro dans l'éditeur de livrée (`js/15q-custom.js`) a été adapté à ces grilles.

**Mesure.** Sur une voiture cabossée de la même façon, l'écart maximal entre un calque et la tôle passe de 0,26 m (numéro) et 0,58 m (logo) à **0,08 m**.

### 2.2 Les voitures abîmées absentes du podium

**Ce que tu voyais.** Sur le podium, à la place d'une voiture abîmée, il n'y avait que des petits points : son numéro et ses logos, flottant dans le vide.

**La cause.** En course, une voiture proche de la caméra est dessinée avec un « squelette », pour que ses roues tournent et que ses suspensions bougent (`js/15zb-vehicules.js`). La copie posée sur le podium gardait le squelette de la voiture d'origine, restée sur la piste. La carrosserie était donc dessinée ailleurs, et seuls les calques restaient sur la marche.

**La correction** (`js/15zf-extras.js`) : sur le podium, on cache la version à squelette et on remet la carrosserie normale, avec ses dégâts.

![Podium avec deux voitures très abîmées](audit-7/podium-voitures-abimees.jpg)

### 2.3 Débris sur la piste : secteur jaune et commissaires qui balaient

**Avant.** Les petits morceaux de carrosserie restaient sur la piste sans que personne ne s'en occupe, ou disparaissaient tout seuls au bout d'un moment.

**Maintenant** (`js/06-fx.js`, `js/15z-incidents.js`) :

1. Un morceau qui s'arrête sur la piste y reste, comme en vrai.
2. Toutes les demi-secondes, le jeu cherche les tas : au moins 4 morceaux à moins de 12 m, ou un gros morceau. Les miettes isolées disparaissent après 4 s, comme avant.
3. Un tas ouvre un **secteur en jaune local** (en règles complètes). Interdit de doubler dans ce secteur : les IA respectent maintenant cette règle elles aussi (partie 3.5).
4. Les commissaires du poste le plus proche viennent **au balai** :
   - ils attendent au bord qu'il y ait un trou dans le trafic ;
   - ils balaient le tas vers le bord le plus proche (0,8 à 1,4 m par coup de balai) ;
   - ils se mettent à l'abri dès qu'une voiture arrive ;
   - ils rentrent à leur poste une fois la piste propre.
5. Les morceaux poussés hors de la piste disparaissent au bout de 30 à 50 s.

Les gros morceaux (aileron, pare-chocs) ne disparaissent plus avant que le commissaire envoyé les ait ramassés (`js/05b-mech.js`).

**En règles « Simple »** (le choix par défaut de la course rapide), il n'y a pas de drapeau jaune : ce mode l'annonce clairement. Mais les commissaires viennent quand même balayer, sans drapeau, quand la piste est libre.

**Sécurité des commissaires.** Sans drapeau, les voitures arrivent à pleine vitesse. J'ai mesuré la plus petite distance entre une voiture et un commissaire :

- **0,57 m** avant : un commissaire rentrait à pied à son poste en traversant la piste, sans regarder ;
- maintenant, il attend un trou dans le trafic. Il le demande assez long pour rejoindre en courant le bord le plus proche, quelle que soit la largeur de la piste ;
- si une voiture arrive pendant qu'il traverse, il court d'abord se mettre à l'abri, puis attend ;
- quand le tas est loin de son poste, il longe la piste par le bord, de son côté, au lieu de marcher sur la trajectoire ;
- résultat : **2,5 m au plus près**, en règles simples comme en règles complètes, sur ville, ovale et rallycross (12 essais, aucun passage à moins de 1,6 m).

| Circuit | Piste dégagée en | Plus près d'une voiture |
|---|---|---|
| Ville (GT) | 30 à 42 s | 2,5 m |
| Ovale moyen (stock-car) | 38 à 41 s | 3,7 m |
| Rallycross | 28 à 29 s | 2,9 m |

Une fois sur six en ville, la piste n'était pas encore propre au bout de 70 s : le trafic était trop dense, et les commissaires ont attendu leur trou au bord plutôt que de risquer leur vie. C'est voulu.

![Commissaires au balai sur l'ovale](audit-7/commissaires-balai.jpg)

### 2.4 Le plan d'arrêt dans la pause : « + et − ne marchent pas »

J'ai cliqué chaque bouton du plan, sur PC et sur téléphone, avant et pendant un arrêt. **Les boutons marchaient, mais rien ne le montrait** :

- réservoir plein, « + » ne pouvait rien ajouter, et rien ne le disait ;
- appui et pression : les boutons choisissent un changement par rapport au réglage actuel, mais le réglage actuel n'était affiché nulle part ;
- en mode Arcade, il n'y a pas d'essence, donc pas de ligne Carburant du tout ;
- pendant l'arrêt (pause dans la boîte), changer les litres ne changeait ni l'essence ajoutée, ni la durée de l'arrêt.

**Maintenant** (`js/15zj-strategie.js`) :

- le titre devient **« ARRÊT EN COURS : MODIFIABLE »** quand tu es dans la boîte ;
- la ligne Carburant affiche **« réservoir 83 / 90 L »**. Si tu demandes plus que la place restante : **« (place : 7 L) »** ;
- « − » et « + » sont **grisés en butée** ;
- Appui et Pression affichent **« réglage 0 → +1 »** ou **« réglage actuel 0 »** ;
- l'estimation dit **« réservoir plein »** quand il n'y a rien à ajouter ;
- un changement pendant l'arrêt recalcule l'essence ajoutée et la durée de l'arrêt ;
- le bandeau des stands dit **« Arrêt : 3 s »**, et « Réparation : … » seulement s'il y a vraiment quelque chose à réparer (`js/15-game.js`).

Sur PC, le panneau est un peu plus large : chaque réglage tient sur une ligne.

Même chose dans les **réglages de la voiture** : les boutons « − » et « + » du carburant sont grisés à 1 et à 10, comme les autres réglages.

![Plan d'arrêt dans la pause, pendant l'arrêt](audit-7/plan-arret-pause.jpg)

### 2.5 L'écran de chargement

**Avant.** Après un appui sur Jouer, le menu restait figé 2 à 3 s en Hyper Max, le temps de construire le circuit et de préparer les effets graphiques.

**Maintenant** (`js/15zk-finitions.js`, nouveau fichier) :

- un écran **« Chargement »** s'affiche dès l'appui, avant le gros calcul ;
- il montre le nom du circuit, la catégorie, une barre animée et une astuce. Il y a 10 astuces : touches, jaune local, feux libres…
- les effets graphiques sont préparés derrière cet écran ;
- l'écran se retire seulement après 3 images de course dessinées ;
- **le compte à rebours des feux attend** : tu ne rates plus le début du décompte.

Mesuré en Hyper Max : l'écran apparaît **0,1 s après le clic** et reste jusqu'à ce que la course soit prête (2 s ici). L'écran marche aussi pour Recommencer, Rejouer, Continuer en carrière et les épreuves spéciales. Il respecte le réglage « animations réduites » du système.

![Écran de chargement](audit-7/chargement.jpg)

### 2.6 Feux libres et faux départ

Nouvelle option dans **Réglages, Course : « Feux au départ arrêté »** :

- **Bloqués** (comme avant) : la voiture ne bouge pas avant l'extinction des feux ;
- **Libres (faux départ pénalisé)** : rien ne te retient au feu rouge. Si tu bouges de plus de 0,9 m avant l'extinction :
  - **« FAUX DÉPART »** s'affiche en grand pendant 1,6 s, puis les feux reviennent ;
  - au feu vert, **« FAUX DÉPART : PÉNALITÉ »** s'affiche : passage par les stands dans les 3 tours.

La pénalité tombe même en règles simples : c'est le principe de l'option.

Vérifié au clavier :

- avec les feux libres, l'accélérateur au rouge donne le faux départ, puis la pénalité au vert ;
- avec les feux bloqués, la voiture bouge de **0 m**.

![Faux départ](audit-7/faux-depart.jpg)

### 2.7 Pas de dépassement sous voiture de sécurité

**Avant.** Sous voiture de sécurité, la file se mélangeait : entre le début de la neutralisation et la relance, **46, 35, 54 et 13 places** changeaient de main sur 4 courses (stock-car Ovale moyen et Petit ovale, Indy Super-ovale, Grand Prix). Pour la mesure, je n'ai compté que les voitures qui ne sont pas passées aux stands.

**Maintenant** (`js/15zk-finitions.js`) :

- chaque IA garde environ 11 m derrière la voiture qui la précède dans la file, à la vitesse de celle-ci ;
- elle peut quand même passer une voiture arrêtée, accidentée ou au ralenti ;
- pendant le **départ lancé**, l'aide ne s'applique pas : le lancement garde déjà chaque voiture dans sa file, en double file. Ma première version imposait aussi la file indienne à ce moment-là : la grille s'étirait, puis se resserrait en accordéon au départ. La série de la partie 6 l'a montré : gros chocs au 1er tour en Indy 0 → 4 et en super-modifiés 0 → 6. C'est corrigé ;
- pour toi (et les joueurs 2 à 4 en écran partagé), c'est l'aide **« Pas de dépassement sous voiture de sécurité »** (Réglages, Conduite), activée par défaut. Si tu la coupes, tu dois rendre la place toi-même, sinon c'est la pénalité.

**Mesure : 0, 0, 0 et 0** place échangée sur les mêmes courses. L'écart dans la file reste de 9 à 12 m.

---

## 3. Ce que la vérification a trouvé en plus

### 3.1 La caméra TV filmait les tribunes

**Le problème.** Les postes de la caméra TV (et du replay) étaient placés 9 m derrière le mur, à 9 m de haut : c'est-à-dire **dans les tribunes**. En ville, ils étaient derrière les immeubles. Les mâts d'éclairage de 18 m étaient pile dans l'axe.

J'ai mesuré en lançant des rayons de la caméra vers la voiture filmée. La voiture compte comme cachée si l'obstacle la cache vraiment (le centre et un côté) : un fil ou un poteau fin ne compte pas. Elle était cachée **16 % du temps sur l'Ovale moyen, 49 % en Ville**, et 8 % sur le Petit ovale, le circuit de Grand Prix et le Super-ovale.

**La correction** (`js/15zk-finitions.js`) :

- chaque poste a maintenant trois positions possibles :
  - une nacelle haute (25 m), au-dessus des tribunes et des mâts ;
  - le poste bas d'origine ;
  - un poste à l'intérieur du circuit ;
- il y a un poste tous les 100 m : un sur trois est un poste principal, les autres servent de secours ;
- la ligne de vue vers la voiture est vérifiée par tranche de 30 m de piste. Le résultat est gardé en mémoire : au plus une mesure nouvelle par image (trois quand il faut changer de poste) ;
- la régie coupe vers un poste qui voit la voiture, ou vers l'hélicoptère si aucun ne la voit (sous un pont, par exemple) ;
- un plan dure au moins une demi-seconde. La régie revient au poste préféré après 6 s de plan au plus tôt ;
- ce qui frôle l'objectif (grillage, poteau tout près) n'est pas dessiné.

**Mesure** (même test) : **1 %, 3 %, 1 %, 0 % et 2 %** du temps. Cela fait environ 16 à 19 changements de plan par minute (9 à 16 avant), comme une vraie retransmission. Le calcul coûte en moyenne moins de 0,2 ms par image.

| Avant | Après |
|---|---|
| ![Replay avant : un pilier au milieu de l'image](audit-7/replay-avant.jpg) | ![Replay après : vue dégagée depuis la nacelle](audit-7/replay-apres.jpg) |

### 3.2 La touche R (replacer la voiture)

**Les problèmes**, mesurés en course :

- la voiture était posée **arrêtée au milieu de la piste**, au premier écart de ±6 m. Sur l'Ovale moyen et le Petit ovale, elle se faisait percuter par le peloton : **jusqu'à 100 % de dégâts** ;
- **pendant un arrêt aux stands**, R sortait la voiture de la voie en plein service ;
- rien n'empêchait d'appuyer en boucle ;
- sur une piste étroite, l'écart de ±6 m pouvait tomber au bord de la piste.

**Maintenant** (`js/15zk-finitions.js`, `js/05-car.js`) :

- impossible dans la voie des stands ou pendant un arrêt. Un message le dit : « Impossible dans la voie des stands » ;
- une fois toutes les 3 s au plus ;
- la voiture est remise dans le bon sens, à l'arrêt. Si elle était sortie (ou presque au bord), elle est posée **au bord de la piste, du côté où elle est sortie**, à 1,8 m du bord, et non plus en pleine trajectoire. Sinon, elle garde sa place sur la largeur de la piste ;
- elle est **« fantôme » pendant 3 s** : elle clignote et les autres la traversent sans choc, le temps de repartir. Si une voiture est encore dessus au bout de 3 s, le fantôme dure jusqu'à ce qu'elle soit partie.

**Mesure** : 24 remises en piste dans le trafic (Ovale moyen, Ville, Petit ovale) : **0 choc, 0 % de dégâts**. Dans la voie des stands, R est refusée.

### 3.3 Conduite au clavier : ce qui marche

Vérifié au clavier, avec de vraies touches :

- **Marche arrière** : frein tenu à l'arrêt, la voiture recule (7 m/s après 2 s) ;
- **Limiteur** : E dans la voie des stands, la vitesse tombe sous la limite ;
- **Excès de vitesse dans la voie** : pénalité, en règles complètes ;
- **Pause pendant un appui** : rien ne fuit.

Rien à corriger.

### 3.4 Boutons et réglages

- **433 boutons** cliqués par le robot, sur tous les écrans, en français et en anglais : **0 erreur JavaScript**.
- Le robot a signalé 13 boutons « couverts ». Ce sont des faux positifs : il garde une course qui tourne derrière les menus, donc le bandeau de course passe devant, et le rendu sans carte graphique est très lent. J'ai recliqué les réglages de la voiture en usage normal, sur PC et sur téléphone : **les 24 boutons marchent** (le seul « sans effet » est le préréglage « Équilibré », déjà choisi).
- **Lecteurs d'écran en anglais** : les étiquettes des boutons sans texte (Retour, Zoom…) restaient en français. Elles sont maintenant traduites (`js/00-i18n.js`).
- **Traduction** : « Gommes » est maintenant traduit « Compound ». J'ai aussi ajouté les textes anglais de tout ce qui est nouveau : astuces, faux départ, réglages, plan d'arrêt.

### 3.5 Jaune local : les IA se doublaient encore

**Le problème.** Dans un secteur en jaune local, chaque IA était seulement bridée à 72 % de sa vitesse de pointe. Une IA plus rapide doublait quand même celle de devant : seul le joueur était puni. J'ai provoqué un tas de débris deux fois par course, sur 6 circuits (Ville, Ovale moyen, Rallycross, Grand Prix, Petit ovale, Super-ovale), et compté les vrais dépassements dans le secteur : plus d'une longueur de voiture gagnée sur une voiture qui roulait normalement. Il y en avait **6**, et **38 contacts** entre voitures dans le secteur. Ils se faisaient surtout à l'entrée du secteur : une IA arrivait à pleine vitesse sur des voitures qui avaient déjà ralenti.

**La correction** (`js/15zk-finitions.js`) :

- dès 100 m avant le secteur, comme un pilote qui voit le panneau jaune, et jusqu'à la sortie, une IA reste environ 9 m derrière la voiture qui la précède sur la piste, retardataire comprise ;
- si deux voitures entrent dans le secteur côte à côte, celle qui était derrière rend la place au lieu de finir le dépassement ;
- l'IA sait maintenant qu'elle est en jaune local : elle freine vraiment jusqu'à la vitesse imposée (avant, elle restait à fond et seule la limite physique la ralentissait, bien moins fort qu'un vrai freinage), et ne tente plus de dépassement (`js/10-ai.js`) ;
- on peut toujours passer une voiture accidentée, arrêtée, au ralenti ou impliquée dans l'incident.

**Mesure** (mêmes débris, mêmes circuits) : **0 dépassement** sur les 6 circuits, et **2 contacts** au lieu de 38. Aucune erreur.

**Et pour toi.** En conduisant la voiture du joueur dans ces secteurs, j'ai trouvé deux défauts dans la règle qui te surveille (`js/15z-incidents.js`) :

- **un faux « rends la place ! »** : rouler côte à côte avec une voiture suffisait. La règle comptait un dépassement dès 2,5 m d'avance, moins qu'une longueur de voiture. En ville, ta voiture a reçu 2 avertissements sans avoir doublé personne. Maintenant, il faut 5 m d'avance. Et passer une voiture en difficulté, qui roule à moins de 60 % de ta vitesse, est permis ;
- **une pénalité qu'on évitait facilement** : après un dépassement sous jaune, tu as 6 s pour rendre la place. Mais si tu sortais du secteur avant la fin des 6 s, l'avertissement s'effaçait : doubler juste avant la fin du jaune n'était jamais puni (6 avertissements, **0 pénalité**). Maintenant, la place reste à rendre après le secteur.

**Mesure** : sans doubler, **0 avertissement** (avant : 2). En doublant exprès dans le secteur : 6 avertissements et **4 pénalités** (avant : 0). Rappel de la règle : pas de pénalité si la voiture doublée repasse devant, et une seule pénalité à la fois.

### 3.6 Les neutralisations : trois défauts

En rejouant toutes les courses pour vérifier que rien n'était cassé (partie 6), j'ai vu **plus de neutralisations qu'avant l'audit** : 25 → 35 sur les 90 premières courses. J'ai noté la cause de chacune (qui appelle la voiture de sécurité, et pourquoi). Trois défauts :

- **Le tonneau** appelait toujours la voiture de sécurité, directement : pas de zone d'incident, pas de commissaires. Même sur un circuit routier, où un accident ordinaire donne d'abord un jaune local. Ce défaut existait déjà avant l'audit. Maintenant, un tonneau compte comme un gros choc : voiture de sécurité sur ovale ; sur route, jaune local, puis voiture de sécurité virtuelle si la voiture ne repart pas (`js/15-game.js`).
- **Les accrochages s'additionnaient** : avec les débris à balayer, une zone d'incident reste ouverte 30 à 40 s au lieu de quelques secondes. Chaque accrochage à moins de 150 m pendant ce temps s'y ajoutait et faisait monter sa gravité, jusqu'à la voiture de sécurité. Maintenant, un accident qui arrive dans une zone sans voiture en cause depuis 8 s est un **nouvel épisode** : sa gravité repart de zéro (`js/15z-incidents.js`).
- **La voiture de sécurité attendait les commissaires** : elle restait en piste tant qu'ils n'étaient pas rentrés à pied à leur poste, d'où des neutralisations de 110 à 160 s. Maintenant, elle rentre dès que la piste est dégagée : plus d'épave, de voiture arrêtée ni de débris.

Le résultat est dans la partie 6.

### 3.7 Ménage

L'ancien code du plan d'arrêt, remplacé depuis l'audit 5 mais resté dans `js/15-game.js`, est supprimé.

---

## 4. Les nouveaux réglages

| Où | Réglage | Choix | Par défaut |
|---|---|---|---|
| Réglages, Course | Feux au départ arrêté | Bloqués · Libres (faux départ pénalisé) | Bloqués |
| Réglages, Conduite | Pas de dépassement sous voiture de sécurité | Non · Oui | Oui |

Les deux sont enregistrés avec ta sauvegarde, et bornés à la lecture comme les autres options (`js/12-save.js`).

---

## 5. Les fichiers touchés

| Fichier | Quoi |
|---|---|
| `js/15zk-finitions.js` (nouveau) | écran de chargement, feux libres et faux départ, file sous voiture de sécurité et sous jaune local, régie TV, touche R, nouveaux réglages |
| `js/05-car.js` | calques en grille qui suivent la tôle ; voitures fantômes dans les contacts |
| `js/10-ai.js` | IA en jaune local : vitesse imposée, pas de dépassement |
| `js/06-fx.js` | débris qui restent sur la piste ; balai |
| `js/15z-incidents.js` | tas de débris, jaune local, commissaires au balai, prudence dans le trafic ; règle du dépassement sous jaune pour le joueur ; épisodes d'incident, fin de neutralisation dès la piste dégagée |
| `js/05b-mech.js` | gros morceaux gardés jusqu'au ramassage |
| `js/15zf-extras.js` | podium : carrosserie des voitures abîmées |
| `js/15zj-strategie.js`, `js/15-game.js` | plan d'arrêt lisible et modifiable pendant l'arrêt ; message des stands ; tonneau passé par les zones d'incident |
| `js/15q-custom.js` | numéro dans l'éditeur de livrée, avec les nouveaux calques |
| `js/12-save.js` | deux nouvelles options |
| `js/00-i18n.js`, `js/00b-lang-en.js` | étiquettes des lecteurs d'écran, textes anglais |
| `css/style.css` | écran de chargement, plan d'arrêt |
| `index.html`, `sw.js` | nouveau fichier, jeu hors ligne à jour |

---

## 6. Rien de cassé ?

**Comment.** J'ai rejoué **les 201 courses** du jeu (chaque catégorie sur chacun de ses circuits), en règles complètes, avec l'IA au volant de toutes les voitures, la tienne comprise. Une fois avec le code d'avant l'audit, une fois avec le code final. Même graine de départ, mêmes réglages.

**Ce qu'il faut savoir avant de lire les chiffres.** La simulation n'est pas répétable à l'identique. J'ai vérifié : la même course, avec le même code et la même graine, rejouée deux fois, ne donne pas les mêmes accidents. Sur les deux dernières séries, au code presque identique, les gros chocs au 1er tour sont passés de 75 à 116 : c'est du bruit. Je ne retiens donc que les écarts nets.

**Résultat** (sans le derby : 195 courses ; le derby est fait pour la casse, et ses chiffres varient du simple au double d'une série à l'autre) :

| | Avant | Après |
|---|---|---|
| Erreurs JavaScript | 0 | **0** |
| Valeurs impossibles (NaN) | 0 | **0** |
| Courses allées au bout | 190 | **192** |
| Voitures à l'arrivée | 3 796 sur 3 828 | **3 792** sur 3 828 |
| Contacts entre voitures | 4 160 | **3 600** (−13 %) |
| Contacts avec le mur | 3 931 | **3 313** (−16 %) |
| Gros chocs | 943 | **843** (−11 %) |
| Voitures détruites | 29 | **23** |
| Crevaisons | 98 | **81** |
| Voitures coincées | 122 | **110** |
| Voitures à contresens | 203 | **191** |
| Sorties de piste | 1 198 | **1 182** |
| Arrêts aux stands | 2 084 | **2 077** |
| Pénalités des IA | 181 | **180** |
| Neutralisations | 49 | **48** |
| Temps de course sous neutralisation | 9,3 % | **10,6 %** |
| Le talent fait le résultat (corrélation) | 0,41 | **0,41** |

Les courses qui ne vont pas au bout (5 avant, 3 après) sont un effet du test : quand la voiture du joueur est détruite, le robot ne sait pas abandonner, et la course ne se termine jamais. Ce n'est pas un blocage du jeu.

**Ce que je retiens :**

- **rien de cassé** : pas d'erreur, autant de voitures à l'arrivée, autant d'arrêts et de pénalités, et le talent des pilotes pèse autant sur le résultat ;
- **moins de casse** : moins de contacts entre voitures et avec le mur, sur les deux dernières séries. Je n'ai pas isolé toutes les causes. Le jaune local et la voiture de sécurité, où les IA ne se doublent plus, y sont pour une part (partie 3.5 : 38 contacts → 2 dans le secteur) ;
- **beaucoup moins de dépassements au total** (85 208 → 66 821), et deux fois moins de changements de leader (10 748 → 5 044). C'est voulu : avant, une bonne partie se faisait sous drapeau jaune, ce qui est interdit. Sur 10 courses mesurées à part, les places gagnées sous jaune passent de **3 093 à 462**, et les changements de leader sous jaune de **1 199 à 236**. Ce compte inclut les places gagnées sans doubler : quand une voiture rentre aux stands ou s'arrête, toutes celles qui la suivent gagnent une place. Au drapeau vert, il y a un peu moins de dépassements (59 → 52 par minute), mais les changements de leader restent stables (123 → 118). Entre les deux dernières séries, au code presque identique, le total des dépassements varie déjà de 11 % : je le note sans en tirer de conclusion ;
- **le temps sous neutralisation monte un peu** (9,3 % → 10,6 %), avec autant de neutralisations. Explication probable : la voiture de sécurité attend maintenant que les débris de carrosserie soient balayés, alors qu'avant ils disparaissaient tout seuls. Avec un code presque identique, ce chiffre était de 11 % sur la série précédente.

**Trois choses que la série a montrées :**

- **plus de neutralisations qu'avant** sur la première série (73 au lieu de 49) : c'étaient les trois défauts de la partie 3.6. Corrigé : 46, puis 48 sur les séries suivantes ;
- **des gros chocs au 1er tour sur les ovales** en départ lancé : la file indienne sous voiture de sécurité s'appliquait aussi pendant le lancement (partie 2.7). Corrigé ;
- **plus de gros chocs sur les petits ovales** (super-modifiés, sprint cars, midgets), sur les trois séries. Ce n'était pas un défaut. J'ai cherché la cause :
  - sans la nouvelle retenue sous jaune local, il y en avait autant (87 contre 96 sur 20 courses), et autant de neutralisations (12 et 12) : ce n'est pas elle ;
  - j'ai rejoué ces 10 courses avec deux autres graines, avant et après. **Avant : 21 neutralisations et 180 gros chocs. Après : 11 et 109**, dont 9 gros chocs à la relance au lieu de 34 ;
  - c'était la série « avant » qui avait eu de la chance sur ces circuits : 2 neutralisations seulement en 16 courses.

**Hors course** : sur le code final, le robot a recliqué les 433 boutons de tous les écrans, en français et en anglais : **0 erreur JavaScript**.

---

## 7. Ce que je n'ai pas corrigé, et pourquoi

- **Le chargement lui-même dure toujours 2 à 3 s en Hyper Max.** L'écran rend l'attente agréable, mais ne la raccourcit pas. Le temps passe à construire tout le décor du circuit en une fois. Pour le réduire, il faudrait le construire petit à petit, ce qui touche à presque tous les fichiers du décor : trop risqué pour un gain d'une seconde.
- **En règles « Simple », pas de drapeau jaune pour les débris.** C'est ce que ce mode promet (« ni drapeau jaune »). Les commissaires balaient quand même, quand la piste est libre. Pour avoir le secteur jaune, choisis les règles « Complet » ou « Personnalisé ».
- **La régie TV coupe un peu plus souvent qu'avant** : environ 16 à 19 plans par minute, contre 9 à 16. C'est le prix d'une voiture visible presque tout le temps. Quand la régie doit trouver un nouveau poste, une image peut coûter quelques millisecondes : 10 à 20 ms ici, sur un ordinateur sans carte graphique, très lent. Ce n'est qu'en caméra TV et en replay.
- **« TOUR DE LANCEMENT » en haut de l'écran** sur les captures prises au début d'une course en départ lancé : ce n'est pas une erreur. C'est le tour derrière la voiture de sécurité avant le départ, et l'indication disparaît au vert.
