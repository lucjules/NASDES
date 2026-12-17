# OVALIA en ligne

Le jeu en ligne d'OVALIA utilise **le même projet Supabase que Trackigami**, mais n'a **rien en commun** avec lui :
toutes les tables et fonctions commencent par `ovalia_`, et rien de Trackigami n'est lu ni modifié.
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
| **Course entre amis** : un salon avec un code de 6 caractères (ou un lien), jusqu'à 8 pilotes avec couleur et numéro, discussion (messages rapides ; texte libre dans les salons privés), « je suis prêt », l'IA complète la grille, l'hôte choisit tout, REVANCHE en un appui | Accueil › MULTIJOUEUR | `js/15zzv-salon.js`, `js/15zzx-menus.js` |
| **Championnat en ligne** en 3 ou 5 manches (barème F1, circuits enchaînés) | réglage « Format » du salon | `js/15zzv-salon.js` |
| **Salons publics** (liste en direct) et **partie rapide** (rejoint un salon public libre, sinon en ouvre un) | Accueil › MULTIJOUEUR | `js/15zzv-salon.js`, `js/15zzx-menus.js` |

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

## La course entre amis

- Les messages entre joueurs passent **directement d'un navigateur à l'autre** (WebRTC). Supabase ne sert qu'à se trouver
  (canaux Realtime `ovalia-room-<CODE>` et `ovalia-room-LOBBY`, présence et messages de mise en relation) ; rien n'est écrit
  en base pendant une course.
- L'**hôte** fait rouler l'IA et arbitre : arrivées, classement final, points du championnat. Chacun pilote **sa** voiture chez
  lui ; les autres voitures sont affichées 0,1 s en arrière, lissées (20 positions par seconde).
- Règles d'une course en ligne : départ arrêté commun (les feux s'éteignent en même temps pour tous), pas de drapeau jaune,
  de pénalités ni de pannes, pas de flashback, pas d'avant-course télé ; même voiture pour tous, pas de rattrapage.
- La pause ne fige pas la course : l'IA conduit pendant la pause, et la course continue quand l'onglet est caché.
- Un joueur qui part : l'IA reprend sa voiture. L'hôte qui part : l'IA reprend les voitures chez chacun et la course se finit.

## Limites connues

- Les temps des classements sont **annoncés par le jeu** : la base refuse les temps impossibles (plus rapides que 55 % du
  temps de référence) et les cadences anormales, mais un tricheur déterminé peut envoyer un faux temps plausible.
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
