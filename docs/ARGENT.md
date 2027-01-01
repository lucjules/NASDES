# L'argent de la carrière

Refait en décembre 2026 sur le modèle des jeux de F1 récents : l'écurie paie la voiture, le pilote touche un salaire, et la montée dépend
des résultats, jamais du compte en banque. Logique : `js/13n-argent.js` ; écrans : `js/15zzzi-argent.js`.

## Pilote sous contrat

**Ce qu'il gagne**

| Gain | Quand | Combien |
|---|---|---|
| Salaire | chaque manche, quoi qu'il arrive (rien de plus pour le sprint) | selon la catégorie, l'écurie et le statut |
| Prime de résultat | de la 1re à la 13e place | la moitié pour un 3e, 5 % pour un 10e, 1 % pour un 13e |
| Sponsor | un peu par course, une prime si l'objectif est tenu | selon les fans |
| Objectif de l'écurie | fin de saison, s'il est tenu | trois salaires |

Repères en première division, difficulté moyenne (salaire / victoire) : karting 200 / 500, late model 1 500 / 2 500, GT 8 000 / 10 000,
Grand Prix 60 000 / 50 000. Depuis le volet C (31 décembre 2026), salaire et primes suivent la durée choisie pour les courses
(`Argent.durK` : courtes ×0,77, moyennes ×1, longues ×1,32) ; les prix, eux, ne suivent pas, et `ref` ne suit la longueur de
saison qu'à moitié (racine carrée). Ce qui se garde toute la carrière (installations, casques de créateur) a un prix plancher
à l'échelle d'une catégorie moyenne (`REF_FLOOR` = 25 000 € de `ref`) : l'acheter en karting ne le rend plus presque gratuit
pour le Grand Prix. Le préparateur est limité à un stage par compétence et par saison, chaque stage de la saison coûtant
plus cher que le précédent. Une dette de fin de saison n'est plus effacée : elle est reportée avec 10 % d'intérêts, bloque
la promotion et les dépenses dans la voiture jusqu'à remboursement.

**Ce qu'il s'offre** (Contrat et argent → Mon argent) : un agent, des séances de préparation, quatre casques de créateur gardés pour toutes ses
carrières. Et ce qui sert à la voiture, dès la première saison (`PERSO`, `js/13n-argent.js`) : **accélérer une amélioration** (moitié du temps) ou réparer
en deux jours une amélioration décevante, des **essais privés** (+8 pièces, une journée par course), un **mécanicien personnel** pour la saison (améliorations 15 % plus
vite, montages plus sûrs), et trois installations à trois niveaux : simulateur (pièces à dépenser), atelier (durée des améliorations), salle de sport (expérience).
Et le grand but : **racheter une écurie**. La moins chère vaut environ deux à quatre saisons de gains d'un bon pilote.

**La voiture** se paie avec une seule monnaie, les **pièces à dépenser** (page Voiture ; voir `docs/CARRIERE.md`, « La voiture »). Elle en gagne à chaque séance, et reçoit une dotation après chaque
course, plus forte pour les écuries mal classées. Le pilote donne une **priorité** (équilibré, moteur, pneus, carrosserie, stands) : l'écurie
la suit si elle s'occupe de la gestion. L'embauche du personnel prend sur les mêmes pièces.

**Monter de catégorie** : un titre, un très bon classement, ou l'objectif tenu avec une place dans les six premiers et une
confiance de 60. Les volants payants n'existent plus.

## Pilote-patron

`W` = la prime d'une victoire de sa saison. Tout est à cette échelle (`PATRON_K`, `js/13m-patron.js`).

- **Rachat** : le prix comprend une caisse de départ (1,5 W), pour ne pas commencer à sec.
- **Caisse de départ** : 2,7 W à la fondation (3,5 W avant le volet C : la ruine était quasi impossible).
- **Plafond de dépenses** : pièces de la voiture, usine et personnel, 1,05 W par course. La paie des courses restantes est réservée
- **Moteur** (`js/13p-moteurs.js`) : son prix remplace 65 % du poste « pièces » d’une course ; le reste part dans les révisions (10 % de W chacune). Du moins cher au plus cher, une saison varie de moins de 10 %.
  d'avance : on ne peut donc pas le dépasser. Les salaires des pilotes et les frais de course n'y comptent pas.
- **Primes de l'équipe** : une part de chaque prime revient aux mécaniciens et aux pilotes (40 % d'une victoire, 12 % d'une 10e place). Gagner
  rapporte donc toujours, mais une bonne écurie ne s'enrichit plus sans fin.
- **Monter de sport** : le droit d'entrée ne dépasse jamais 75 % de la caisse, et une avance du sponsor complète jusqu'à 1,9 W (`K.entryMax`, `K.entryCash`).
- **Partage des bénéfices** : en fin de saison, l'écurie garde 6 W de réserve (plus s'il le faut pour monter de catégorie) et partage 60 % du
  reste avec l'équipe. Le moral du coéquipier monte de 5 points.

## Anciennes sauvegardes

`ecoV: 2` marque la nouvelle échelle. À la première lecture, salaire, offres et sponsor sont recalculés. L'argent d'un pilote ne bouge pas ;
la caisse d'un patron suit ses nouvelles recettes. Les carrières d'histoire gardent leurs montants.

Depuis la monnaie unique : les anciens points de R&D sont repris (trois pour une pièce à dépenser ; en euros chez un patron) et les projets
commencés reçoivent une date de fin.

## Régler et vérifier

Changer `SCALE` (salaire et victoire par catégorie), `COST` (prix en points), `K.cap`, `K.prim`, `K.keep` et `K.share`, puis lancer :

- `node tools/audit/intersaison.js --seasons=4` : la voiture ne coûte rien au pilote, le salaire est le premier gain d'un pilote moyen, prix d'une écurie en saisons ;
- `node tools/audit/patron.js --cats=gp` : jamais de dette pour une écurie bien gérée, plafond respecté, l'argent se dépense ;
- `node tools/harness/achats.js --cats=kart` : chaque bouton d'achat fait son effet, avec la bonne monnaie.

Mesuré le 25 décembre 2026 : en Grand Prix, un pilote moyen a gagné 1 944 000 € de salaire et 82 080 € de primes de course en quatre saisons ; un
patron moyen passe de 3,5 à 5,3 W en cinq saisons. Un patron champion se stabilise
autour de 12 W (GP et karting, sept saisons ; 29 W en GP avant le partage des bénéfices), avec les mêmes résultats en piste.

## Crise et faillite (volet C v7, C1/C11)

La dette de fin de saison est reportée avec 10 % d'intérêts et donne un niveau de crise selon son poids en
« victoires » (patron : `W`, la prime de victoire de l'écurie ; pilote : sa prime de victoire) : niveau 1 dès qu'elle
existe, 2 au-delà d'une demi-victoire, 3 au-delà d'une victoire. Effets : sponsor principal ×0,7 / ×0,5 / ×0,3,
plafond de dépenses patron −15 % / −30 % / −45 %, un partenaire de moins dès le niveau 2, pas d'entrée dans une
catégorie au-dessus dès le niveau 2, promotion bloquée (et relégation si on restait).

**Faillite définitive** (`Argent.bankruptRisk`, exécutée par `Career.endSeason`) : deux fins de saison de suite en
crise grave (niveau ≥ 2, compteur `crisisYears` sauvegardé), ou une dette au-delà de 2,5 victoires d'un coup. La
première saison grave affiche un avertissement chiffré à l'intersaison et dans « Mon argent » (dette, ratio,
plafond, sorties) : on ne tombe jamais sans l'avoir vu venir, sauf dette irrécupérable. Sorties avant l'échéance :
rembourser, vendre son écurie soi-même au prix plein à l'intersaison, ou finir une saison sous le niveau 2 (le
compteur repart de zéro).

En faillite, l'écurie du patron est vendue d'office à 60 % de sa valeur (`Patron.bankruptcy`) : les créanciers
prennent ce qu'ils peuvent dans le produit de la vente, le reste de la dette est effacé, et le joueur **reste
premier pilote de la même équipe** pour une saison avec une prime de signature de deux salaires (réputation −8,
cote fans −15). La carrière continue ; racheter une écurie plus tard reste possible au marché. Sans écurie à
vendre, la dette est restructurée une fois : plafonnée à une demi-victoire, le reste effacé, promotion bloquée
jusqu'à remboursement. Le bilan est dans le résumé d'intersaison (`summary.bankrupt`), un mail de la fédération
l'annonce, et `bankruptions` compte les faillites vécues dans la sauvegarde.

**Échelles des offres** (C19) : toutes les cartes d'offre affichent l'échelle là-bas (salaire de base / prime de
victoire, division et durée des courses comprises, `Argent.offerScale`/`scaleLabel`) — renouvellements, montées,
autres disciplines, engager son écurie (avec la victoire de l'écurie), vendre et signer, offres d'autres
catégories, marché des écuries, sponsors et partenaires.
