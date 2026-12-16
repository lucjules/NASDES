# OVALIA en ligne

Le jeu en ligne d'OVALIA utilise **le même projet Supabase que Trackigami**, mais n'a **rien en commun** avec lui :
toutes les tables et fonctions commencent par `ovalia_`, et rien de Trackigami n'est lu ni modifié.
Le jeu reste **entièrement jouable sans Internet** : l'onglet « En ligne » dit simplement que la connexion manque.

## Ce que le joueur a

| Quoi | Où dans le jeu | Fichier |
|---|---|---|
| **Pilote en ligne** : un pseudo, un code personnel pour le retrouver sur un autre appareil, « tout effacer en ligne » | Accueil › EN LIGNE | `js/15zzs-enligne.js` |
| **Sauvegarde en ligne** : envoyer / récupérer toute la partie, conflit entre deux appareils, envoi automatique après chaque course | Accueil › EN LIGNE | `js/15zzs-enligne.js` |
| **Classements du monde** au contre-la-montre (par catégorie et circuit) et aux défis de la semaine (médailles, chrono de la semaine) | onglets Contre-la-montre et Défis de la semaine | `js/15zzt-classements.js` |
| **Fantômes** des meilleurs pilotes, téléchargés en un appui | classement du contre-la-montre | `js/15zzt-classements.js` |
| **Course entre amis** : un salon avec un code de 6 caractères, jusqu'à 8 pilotes, l'IA complète la grille, l'hôte choisit tout | Accueil › EN LIGNE | `js/15zzv-salon.js` |
| **Championnat en ligne** en 3 ou 5 manches (barème F1, circuits enchaînés) | réglage « Format » du salon | `js/15zzv-salon.js` |
| **Salons publics** (liste en direct) et **partie rapide** (rejoint un salon public libre, sinon en ouvre un) | Accueil › EN LIGNE | `js/15zzv-salon.js` |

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
partie rapide, championnat en 3 manches, pause, départ d'un joueur, perte de l'hôte.

```
node tools/harness/en-ligne.js
node tools/harness/en-ligne.js --lang=en --skip=classements
```

Paramètres d'adresse : `?online=local` (faux serveur du banc), `?online=off` (jeu en ligne coupé),
`?net=local` (mise en relation entre onglets du même navigateur, sans serveur).

## Tout retirer

```sql
drop function if exists public.ovalia_register, public.ovalia_me, public.ovalia_forget, public.ovalia_submit_time,
  public.ovalia_board, public.ovalia_ghost, public.ovalia_week_board, public.ovalia_week_submit, public.ovalia_save_put,
  public.ovalia_save_get, public.ovalia_week_now, public.ovalia_week_ok, public.ovalia_rank_of, public.ovalia_name_ok,
  public.ovalia_who, public.ovalia_hash, public.ovalia_hit;
drop table if exists public.ovalia_times, public.ovalia_weeks, public.ovalia_saves, public.ovalia_rate, public.ovalia_refs,
  public.ovalia_players;
```
