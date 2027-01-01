# Volet E — monoplaces, endurance, en ligne

Référence : F1 25 adaptée à chaque discipline, le fun d'abord quand la réalité est ennuyeuse.

## Essais libres et plateaux

- Réglage « Essais libres avant les qualifications » (Non / Courts / Longs, courts par défaut) :
  monoplaces et endurance (Grand Prix, régionale, Espoirs, électrique, Indy, GT, proto, hyper),
  en course rapide et en week-end de carrière. Séance libre sans élimination, bouton PASSER,
  bouton RÉGLAGES au garage pendant les essais ; le stock de pneus des qualifications est rendu
  intact à la fin des essais. La séance n'est pas dans le programme sauvegardé du week-end :
  les sauvegardes en cours gardent leurs indices de séances.
- Plateau par discipline : Indy 27, formule régionale 30, endurance (GT, proto, hyper) 30.
  En course rapide, « Auto » suit ce plateau ; un choix explicite reste respecté.

## Qualifications Indy selon le tracé

- Ovale : deux tours lancés seul en piste, la moyenne des deux compte (un tour annulé ne compte
  pas). Les IA sont modélisées sur la même moyenne, la simulation de week-end aussi.
- Routier : format classique Q1, Fast 12, Fast 6.

## Formule électrique : mode attaque obligatoire

- Réglage « Mode attaque » : 2 × 45 s, 1 × 90 s ou 3 × 30 s, obligatoires ; ou « Libre, sans
  obligation ». Course très courte : une activation courte.
- Activation uniquement dans la zone hors trajectoire à mi-circuit ; avertissement quand on
  traverse la zone et au dernier tour s'il reste des activations.
- Pénalité : 10 s par activation obligatoire non utilisée, ajoutée au temps à l'arrivée,
  joueur et IA (les IA utilisent toutes leurs activations avant l'arrivée).
- En ligne, l'hôte choisit le plan pour tout le salon.

## Endurance : gommes, relais, hyperpole, point du meilleur tour

- Gommes sèches resserrées : GT et proto une seule gomme sèche + pluie ; hyper deux gommes
  sèches (moyennes et dures) + pluie. Les anciens choix sont repliés vers la gomme permise.
- Hypercars et GT sur la même piste (multi-classes, comme les prototypes).
- Relais de pilotes hors histoire : course rapide et carrière GT/proto/hyper, courses de
  8 tours et plus, réglage « Relais de pilotes » (oui par défaut), jamais en ligne ni en sprint.
  Changement de pilote aux stands (+6 s), coéquipier IA, vitesses d'observation ×1/×2/×4.
- Hyperpole par classe en multi-classes : les 5 meilleurs de chaque classe passent en hyperpole
  (proto et GT), classement par classe puis au temps. La séance simulée (sans joueur) garde
  les 10 meilleurs au général : le plateau simulé ne connaît pas les classes.
- Point du meilleur tour branché : +1 point à l'auteur du meilleur tour s'il finit dans les
  points, en monoplaces et endurance, course principale seulement — carrière, week-end simulé,
  championnat personnalisé et championnat en ligne. Le bandeau ne l'annonce que là où le point
  est réellement ajouté.

## En ligne (client seulement, aucun SQL)

Champs de configuration optionnels (`grid`, `start`, `yellow`, `feAtk`) : un ancien client les
ignore. Si un invité n'annonce pas la capacité `cap` dans son `hi`, l'hôte retombe sur le
protocole commun pour cette course (pas de neutralisations, pas de départ lancé, durée bornée
à 10 %, mode attaque par défaut) et le dit.

- Durée jusqu'à 25 % (indice 5 des durées).
- Grille au classement du salon (option de l'hôte) : points du championnat, victoires, puis
  ordre de la dernière course. La grille est calculée par l'hôte et envoyée explicitement,
  comme avant : compatible avec les anciens invités.
- Départ lancé sur ovale (option de l'hôte) : tour de lancement derrière la voiture de
  sécurité. Le feu vert de fin de neutralisation est calculé localement par chaque client ;
  l'hôte arbitre toujours les arrivées et le classement.
- Neutralisations et manches (stages) en salon privé seulement, option de l'hôte : l'hôte
  arbitre (messages optionnels `cau`/`stg`), les invités appliquent son arbitrage. Un invité
  signale son accident (`inc`) ; l'hôte vérifie l'état de sa voiture (abandon, dégâts ≥ 50 %,
  ou quasi à l'arrêt) et limite à un signalement toutes les 15 s avant de neutraliser.
  La relance (fin de neutralisation) reste calculée localement : de petits écarts de timing
  entre clients sont possibles, l'hôte garde le dernier mot sur le classement.
- Pas de qualifications synchronisées en ligne : chaque client pilote sa voiture chez lui et
  l'hôte arbitre ; une séance commune demanderait de nouveaux états de protocole, la gestion
  des abandons/reconnexions et la validation de temps auto-déclarés. La grille au classement
  du salon couvre le besoin sans casser l'anti-triche ni le protocole.
- Vie privée inchangée : aucune collecte ajoutée, aucune promesse nouvelle (voir
  docs/VIE-PRIVEE.md).
