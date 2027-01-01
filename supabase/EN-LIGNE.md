# OVALIA en ligne

Le jeu en ligne d'OVALIA utilise **le même projet Supabase que Trackigami** : toutes les tables et fonctions
commencent par `ovalia_` et rien de Trackigami n'est lu ni modifié, mais le couplage existe quand même —
même quota, mêmes limites et facturation, même incident, même clé publique, même surface Realtime
(canaux publics à garder activés), risque de migration croisée. Une saturation ou une suspension du projet
couperait OVALIA. Avant une ouverture publique, un projet dédié est recommandé.
Le jeu reste **entièrement jouable sans Internet** : le menu Multijoueur dit simplement que la connexion manque.
Les **comptes d'OVALIA sont à part** : pas de Supabase Auth, aucun lien avec les comptes de Trackigami.

## Ce que le joueur a

| Quoi | Où dans le jeu | Fichier |
|---|---|---|
| **Compte** : pseudo + mot de passe, code de secours (mot de passe oublié), plusieurs appareils, déconnexion, suppression ; ou **invité** (un simple pseudo sur l'appareil) | premier lancement (« Bienvenue »), puis la pastille du pilote en haut de l'accueil | `js/15zzw-comptes.js` |
| **Sauvegarde en ligne** : envoyer / récupérer toute la partie, conflit entre deux appareils, envoi automatique après chaque course | Mon compte | `js/15zzs-enligne.js`, `js/15zzw-comptes.js` |
| **Amis et messages** : demande d'ami par pseudo, qui est en ligne (menu, course, salon), invitations à un salon, « X a battu ton temps » | boutons Amis et Messages en haut de l'accueil, bandeau d'invitation | `js/15zzw-comptes.js` |
| **Classements du monde** au contre-la-montre (par catégorie et circuit) et aux défis de la semaine (médailles, chrono de la semaine) | onglets Contre-la-montre et Défis de la semaine | `js/15zzt-classements.js` |
| **Fantômes** des meilleurs pilotes, téléchargés en un appui | classement du contre-la-montre | `js/15zzt-classements.js` |
| **Course entre amis** : un salon avec un code de 6 caractères (ou un lien), jusqu'à 8 pilotes (moins si la catégorie en fait courir moins : 2 en drift) avec couleur et numéro, discussion (messages rapides ; texte libre dans les salons privés), « je suis prêt », l'IA complète la grille, l'hôte choisit tout, REVANCHE en un appui | Accueil › MULTIJOUEUR | `js/15zzv-salon.js`, `js/15zzx-menus.js` |
| **Championnat en ligne** en 3 ou 5 manches (barème F1, circuits enchaînés) | réglage « Format » du salon | `js/15zzv-salon.js` |
| **Salons publics** (liste en direct : un salon créé, passé en public, rempli ou fermé apparaît ou change en une ou deux secondes chez ceux qui regardent, sans rien toucher) et **partie rapide** (rejoint un salon public libre, sinon en ouvre un) | Accueil › MULTIJOUEUR | `js/15zzv-salon.js`, `js/15zzx-menus.js` |

## La base (`ovalia-1-en-ligne.sql`)

Déjà appliqué au projet (migration `ovalia_1_en_ligne`). Rejouable sans risque (`if not exists`, `create or replace`).

- Tables : `ovalia_players` (pseudo, empreinte du code), `ovalia_refs` (temps de référence de chaque catégorie × circuit,
  206 lignes), `ovalia_times` (meilleur temps et fantôme par classement), `ovalia_weeks` (médailles et chrono de la semaine),
  `ovalia_saves` (une sauvegarde par pilote, avec numéro de version), `ovalia_rate` (compteurs anti-abus).
- **Aucune table n'est lisible ni modifiable directement** : RLS activée sans politique, droits retirés à `anon` et
  `authenticated`. Tout passe par des fonctions `ovalia_*` (security definer, `search_path` vide).
- Un pilote est identifié par un **code secret** de 26 caractères (130 bits) tiré au hasard par le jeu ; la base n'en garde
  que l'empreinte SHA-256. Le jeu n'a que la clé publique (« publishable ») du projet, jamais la clé de service.
- Plafonds : cadence par pilote et globale, taille des fantômes (40 000 caractères) et des sauvegardes, place totale occupée.

## Comptes et amis (`ovalia-2-comptes.sql`)

Déjà appliqué au projet (migrations `ovalia_2_comptes` et `ovalia_2b_register_sessions`). À passer après l'étape 1 ; rejouable.

- Un pilote de l'étape 1 devient un **compte** quand il reçoit un mot de passe (bcrypt) ; son pseudo sert d'identifiant.
  Les anciens pilotes gardent tout (temps, fantômes, sauvegarde) et peuvent ajouter un mot de passe depuis Mon compte.
- Chaque appareil connecté a **son propre jeton** (table `ovalia_sessions`, empreinte seulement) : se déconnecter n'efface que
  celui de l'appareil. Le **code de secours** (16 caractères, montré une seule fois) remplace un mot de passe oublié.
- 10 essais faux de suite : compte bloqué 15 minutes. Ces erreurs sont rendues (`{ "err": … }`) au lieu d'être levées, pour que
  le compteur d'essais ne soit pas annulé.
- Amis (`ovalia_friends`, 200 au plus), messages (`ovalia_inbox`, les 100 derniers), présence (le jeu se signale chaque minute ;
  le code du salon n'est montré qu'aux amis).
- Toujours aucune table lisible directement : tout passe par des fonctions `ovalia_*`.

## Anti-triche des classements (`ovalia-3-anti-triche.sql`)

Déjà appliqué au projet (migrations `ovalia_3_anti_triche_planchers` et `ovalia_3_anti_triche_fantomes`). À passer après
l'étape 2 ; rejouable.

- Chaque tableau a un **plancher** calculé par le jeu (`node tools/harness/planchers.js`) : 85 % du tour parfait de la ligne
  idéale, voiture dans ses meilleurs réglages, au niveau de physique le plus rapide. Plus vite, c'est physiquement impossible :
  refusé (`ovalia:time`). Avant, seul « 55 % du temps de référence » était refusé.
- Chaque temps du contre-la-montre doit venir avec **son fantôme**, et la base le relit (`ovalia_ghost_ok`) : somme de
  contrôle, catégorie et circuit, temps annoncé, un relevé toutes les 0,12 s, vitesse sur chaque tranche de 1,2 s (au plus
  1,1 × la pointe la plus favorable de la catégorie), pas de saut, tour bouclé, longueur du tour plausible. Sinon : refusé
  (`ovalia:ghost`). Au chrono de la semaine, le fantôme reste facultatif mais il est vérifié s'il est là.
- Les fonctions de lecture des fantômes ne sont pas appelables de l'extérieur.

## Un classement pour chaque circuit (`ovalia-4-tous-les-tableaux.sql`)

Déjà appliqué au projet (migration `ovalia_4_tous_les_tableaux`, 26 décembre 2026). À passer après l'étape 3 ; rejouable.

- 134 des 329 tableaux que le jeu propose au chrono manquaient dans la base (tourisme, poids lourds, Formule Espoirs, grands
  tracés…) : le temps y était refusé sans que le joueur le sache. Le fichier les ajoute, sans toucher aux anciens ni aux temps déjà envoyés.
- `ovalia_board` dit si le tableau existe (`open`).
- Si un tableau manque, le jeu garde le temps sur l'appareil (12 au plus) et le propose de nouveau à chaque ouverture.
- Un circuit ou une catégorie en plus : `node tools/harness/planchers.js` donne les lignes à ajouter ; le banc `arrivees-en-ligne` échoue si un
  tableau manque.
- Tous les modes de conduite (Arcade, Simulation, Réaliste) partagent le même classement. Les voitures d'époque n'en ont pas, et l'écran le dit.

## Anti-triche des courses en ligne (`js/15zzz-arbitre.js`)

Trois protections, qui se complètent :

1. **Verrou** (chez chaque joueur) : au départ, le jeu relève sa voiture, ses réglages physiques et les fonctions dont dépend la
   course (pilotage, physique, réseau, horloges). Une modification à la console pendant la course est **annulée** aussitôt et
   **signalée** ; dégâts réparés, carburant ajouté, pneus neufs hors des stands : pareil. Un jeu accéléré chez soi aussi.
2. **Empreintes** : en entrant dans un salon, le jeu envoie l'empreinte de ses réglages (un jeu pas à jour ou modifié est
   refusé : « mettez-vous à jour »). En course, toutes les 2 s, chacun envoie l'empreinte de sa voiture et de sa physique, et ce
   que son verrou a vu.
   Une voiture différente de celle de l'hôte (modifiée avant le départ) est disqualifiée ; plus d'empreinte alors que les
   positions arrivent, c'est la protection coupée : disqualifié aussi.
3. **Arbitre** (chez l'hôte, pour chaque invité ; chez chaque invité, pour l'hôte) : chaque position reçue est comparée à ce que
   la voiture peut faire au mieux (meilleurs réglages, aspiration, gommes, batterie) : vitesse, avance sur la piste (raccourcis,
   jeu accéléré), accélération, adhérence en virage (vitesse au sommet de chaque virage serré), téléportation, horloge de
   l'envoyeur, temps au tour. Les seuils viennent de centaines de courses d'IA dans toutes les catégories (Arcade, Réaliste,
   pluie), avec de la marge ; une faute isolée ne suffit pas, il en faut plusieurs en une minute.

Sanction : le tricheur est **DSQ** chez tous (tour des positions, classement, résultats, discussion), sans place ni points de
championnat, **exclu du salon** et ne peut pas y revenir (ni sous le même pseudo). Un **hôte** qui triche ne peut pas être exclu
(c'est son salon) : chez chaque invité, il est classé DSQ et la course est déclarée non valable.
Version du jeu en ligne : `NET_VER` (js/15zzu-reseau.js ; les versions ne se mélangent pas).

**Gardien permanent** (hors ligne aussi, dans tous les modes) : une fois le jeu chargé, les fonctions de la simulation et toutes
les tables qui font la performance d'une voiture (réglages, catégories, modèles, gommes, moteurs, circuits…) sont relevées et
revérifiées chaque seconde et avant tout envoi. Une retouche est annulée et la session est marquée : plus rien ne part en ligne
(records, défis de la semaine, sauvegarde, salons) jusqu'au rechargement. Au contre-la-montre et aux défis de la semaine, la
voiture et la physique relevées au départ en plus : une voiture modifiée est remise d'origine et le tour ne compte pas ; le
temps de jeu suit le temps réel, un jeu accéléré ou ralenti se voit.

Banc : `node tools/harness/anti-triche.js` (A : courses honnêtes dans toutes les catégories, personne n'est puni ; B : six
tricheries simulées, toutes prises ; C : vrais salons à trois navigateurs, tricheries à la console). Au contre-la-montre, un
record fait avec une voiture ou un jeu modifiés en cours de route n'est pas envoyé au classement du monde.

## La course entre amis

- Les messages entre joueurs passent **directement d'un navigateur à l'autre** (WebRTC). Supabase ne sert qu'à se trouver
  (canaux Realtime `ovalia-room-<CODE>` et `ovalia-room-LOBBY`, présence et messages de mise en relation) ; rien n'est écrit
  en base pendant une course.
- L'**hôte** fait rouler l'IA et arbitre : arrivées, classement final, points du championnat. Chacun pilote **sa** voiture chez
  lui ; les autres voitures sont affichées 0,1 s en arrière, lissées (20 positions par seconde).
- **Départ synchronisé** : chaque joueur mesure l'écart entre son horloge et celle de l'hôte (aller-retour des messages, la
  mesure la plus rapide gagne) ; l'hôte annonce une heure de départ commune quand tout le monde a chargé la course, et chacun
  lance ses feux à cette heure-là. Un joueur qui charge plus lentement rattrape le temps perdu (la simulation avance plus vite
  le temps de revenir à l'heure), personne ne part en retard.
- Règles d'une course en ligne : départ arrêté commun (les feux s'éteignent en même temps pour tous), pas de drapeau jaune,
  de pénalités ni de pannes, pas de flashback, pas d'avant-course télé ; même voiture pour tous, pas de rattrapage.
- **Une seule arrivée** : chacun franchit la ligne à sa propre montre et l'annonce ; l'hôte l'accepte dans la limite du retard du réseau, remet les
  arrivées en ordre et envoie le classement. Le bilan (statistiques, trophées, étoiles) attend ce classement officiel.
- **Drift et derby** : les points et les dégâts d'une voiture sont ceux de son pilote, envoyés avec sa position. Chacun déclare sa propre élimination ;
  l'hôte prononce la fin du derby.
- La pause ne fige pas la course : l'IA conduit pendant la pause, et la course continue quand l'onglet est caché.
- Un joueur qui part : l'IA reprend sa voiture. L'hôte qui part : l'IA reprend les voitures chez chacun et la course se finit.

## Limites connues

- Les temps des classements sont **annoncés par le jeu** : la base refuse les temps physiquement impossibles et les fantômes
  qui ne tiennent pas debout, mais un tricheur très déterminé peut encore fabriquer un tour plausible (un peu meilleur que le
  sien, avec un fantôme cohérent). Les médailles des défis de la semaine ne sont pas vérifiées.
- En course, tout ce qui tourne dans le navigateur d'un joueur peut, en théorie, être contourné ; c'est pourquoi l'arbitre
  juge aussi ce que la voiture **fait** (positions reçues), pas seulement ce que le jeu dit. Une triche discrète qui ne donne
  presque rien (quelques pour cent, sur une voiture qui n'atteint pas sa pointe) peut passer sous les seuils.
- La mise en relation n'utilise que des serveurs STUN publics (Google, Cloudflare) : deux joueurs derrière des réseaux très
  fermés (certains réseaux d'entreprise ou mobiles) peuvent ne pas réussir à se connecter. Le jeu le dit et propose d'essayer un
  autre réseau ou d'inverser l'hôte. Un serveur TURN réglerait ce cas.
- Les canaux Realtime sont ouverts avec la seule clé publique, sans compte : il faut que l'option « Allow public access » des
  canaux Realtime reste active dans le projet (elle l'est).

## Tester sans Internet

Le banc `tools/harness/en-ligne.js` fait tout tourner contre `tools/harness/faux-serveur.js` (copie en mémoire des fonctions
de la base et petit serveur Realtime), avec trois navigateurs : pilote et sauvegarde, classements et fantômes, salon public,
partie rapide, championnat en 3 manches, revanche, pause, départ d'un joueur, perte de l'hôte ; comptes (création, connexion sur
un 2e appareil, code de secours, blocage après 10 essais, déconnexion, suppression) et amis (demande, présence, invitation).

```
node tools/harness/en-ligne.js
node tools/harness/en-ligne.js --lang=en --skip=classements,course
```

Paramètres d'adresse : `?online=local` (faux serveur du banc), `?online=off` (jeu en ligne coupé),
`?net=local` (mise en relation entre onglets du même navigateur, sans serveur).

## Modération, présence et vie privée (client, 31 décembre 2026)

- **Discussion** : messages tout faits en salon public, texte libre seulement en salon « avec le code »
  (quiconque a le code ou le lien peut entrer ; le canal Realtime est public). Côté client : filtre
  (insultes FR/EN et coordonnées masquées à l'envoi, au relais et à la réception), masquer la discussion,
  couper le texte libre, **bloquer** un joueur (messages, invitations, demandes et messages système
  masqués sur l'appareil) et **signaler** un message (gardé sur l'appareil ; envoi serveur seulement si
  l'étape 5 ci-dessous est appliquée).
- **Mode invisible** (Mon compte) : le ping de présence s'arrête, les amis voient « hors ligne » ; en
  échange, plus d'invitations ni de nouvelles en direct.
- **Vie privée joueur** : [`../docs/VIE-PRIVEE.md`](../docs/VIE-PRIVEE.md) et écran Mon compte → Vie privée.
  Rappel : en course en ligne (WebRTC, STUN Google/Cloudflare, pas de TURN), l'adresse IP de chaque
  joueur est visible des autres joueurs du salon ; certains réseaux fermés empêcheront la connexion.
- **Sessions** : jeton en `localStorage` (voir banc anti-XSS dans `statique.js`). Le jeu branche
  « Déconnecter les autres appareils » (Mon compte) ; l'expiration à 180 jours et la révocation au
  changement de mot de passe sont fournies à l'étape 5, appliquée le 1er janvier 2027.

## Étape 5 : modération serveur (`docs/supabase/ovalia-5-moderation.sql`) — APPLIQUÉE le 1er janvier 2027

Signalements (`ovalia_reports`, plafond 20/jour, lecture réservée au tableau de bord), blocages côté
serveur (`ovalia_blocks` + gardes sur demandes d'ami et messages système ; le jeu appelle déjà
`ovalia_block`, échec silencieux tant que ce n'est pas appliqué), mot de passe nouveau ≥ 10 caractères
(les anciens de 6 restent valables pour se connecter), révocation des autres sessions (branchée dans
Mon compte), effacement de présence pour le mode invisible, expiration des sessions à 180 jours,
révocation au changement/récupération de mot de passe, version précédente de la sauvegarde en ligne
(`ovalia_saves_prev` + `ovalia_save_prev_get`, pas encore branchée dans l'interface), et codes de salon
de 8 caractères dans présence/invitations. Appliquée par le propriétaire le 1er janvier 2027, comme l'étape 6 (`docs/supabase/ovalia-6-classements-mode.sql`,
classements par mode de conduite). Reste à vérifier sur le vrai serveur : un signalement depuis le jeu arrive,
un joueur bloqué ne peut plus envoyer de demande ni d'invitation, « Déconnecter les autres » déconnecte bien
l'autre appareil, un temps par mode apparaît dans son tableau. Étape 7 (`ovalia-7-reports.sql`, rapports de bug
avec capture) : pas encore appliquée, le client garde les rapports sur l'appareil en attendant.

## Tout retirer

```sql
drop function if exists public.ovalia_account_create, public.ovalia_account_delete, public.ovalia_card, public.ovalia_fail,
  public.ovalia_friend_add, public.ovalia_friend_answer, public.ovalia_friend_del, public.ovalia_friend_of, public.ovalia_friends,
  public.ovalia_inbox_get, public.ovalia_invite, public.ovalia_login, public.ovalia_logout, public.ovalia_mail,
  public.ovalia_name_free, public.ovalia_pass_ok, public.ovalia_pass_set, public.ovalia_ping, public.ovalia_rescue,
  public.ovalia_rescue_hash, public.ovalia_rescue_make, public.ovalia_rescue_new, public.ovalia_session_add;
drop table if exists public.ovalia_inbox, public.ovalia_friends, public.ovalia_sessions;
drop function if exists public.ovalia_register, public.ovalia_me, public.ovalia_forget, public.ovalia_submit_time,
  public.ovalia_board, public.ovalia_ghost, public.ovalia_week_board, public.ovalia_week_submit, public.ovalia_save_put,
  public.ovalia_save_get, public.ovalia_week_now, public.ovalia_week_ok, public.ovalia_rank_of, public.ovalia_name_ok,
  public.ovalia_who, public.ovalia_hash, public.ovalia_hit;
drop table if exists public.ovalia_times, public.ovalia_weeks, public.ovalia_saves, public.ovalia_rate, public.ovalia_refs,
  public.ovalia_players;
```
