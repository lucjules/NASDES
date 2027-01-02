# Vie privée — ce que le jeu garde et envoie

*Version courte, écrite pour être lue par un joueur (et un parent). Elle
décrit le jeu réel au 31 décembre 2026. Ce n'est pas un avis juridique :
avant une ouverture publique, fais-la relire et complète les mentions
légales (responsable, contact, durées de conservation) — voir
[`PUBLIER.md`](PUBLIER.md).*

## Arbitrage en ligne, en clair

En salon, l'hôte arbitre les arrivées. Un temps ou une position peut être
écarté si le jeu détecte une incohérence nette (vitesse ou accélération
impossibles, tour sous le tour parfait calculé, horloge accélérée) ; les
seuils sont mesurés sur des courses d'IA avec marge, pour ne pas punir un
joueur honnête sur une connexion lente. Il n'y a pas d'appel automatique :
en cas de désaccord, le journal technique local (Réglages → Partie) aide à
signaler le bug. Les classements affichent des temps déclarés par les
appareils, modes mélangés sauf tableaux par mode.

## À compléter par l'auteur avant ouverture publique

- Responsable du traitement : **à nommer** (personne ou structure).
- Contact (vie privée, suppression de compte) : **à publier**.
- Durées de conservation (compte, présence, messages, sauvegardes) : **à fixer**.
- Âge minimum / accord parental : **à décider** (voir « Mineurs » plus bas).
- Relecture juridique de cette page : **à faire**.
- Licence du code : MIT proposée dans `LICENSE`, **choix à valider par l'auteur** ;
  nom « OVALIA » : **disponibilité/marque non vérifiées** ; conditions OpenRAIL
  des voix : **à vérifier** (voir `CREDITS.md`).

## En résumé

- **Sans compte et sans jouer en ligne** : ta partie reste dans ton
  navigateur (stockage local). Rien n'est envoyé à un serveur de jeu.
  L'hébergeur du site voit quand même ton adresse IP quand ton navigateur
  télécharge le jeu, comme pour n'importe quel site.
- **Avec un compte** : un pseudo, une empreinte de ton mot de passe
  (jamais le mot de passe en clair), une empreinte de ton code de secours,
  tes sessions d'appareils, tes amis, tes messages système (invitations,
  demandes d'ami, « X a battu ton temps »), ta présence, tes temps et
  fantômes de classement, et — si l'envoi automatique est activé — une
  copie complète de ta partie sont stockés sur le serveur du jeu
  (Supabase). L'envoi automatique est **coupé par défaut** : il ne
  s'active que si tu coches la case à la création du compte ou dans
  Mon compte. Aucun e-mail n'est demandé. Il n'y a pas de publicité et
  pas de traqueur publicitaire dans le jeu.
- **En course en ligne** : les autres joueurs du salon voient ton pseudo,
  ta livrée, tes messages, et ton **adresse IP** (la course se joue en
  direct entre navigateurs, WebRTC). Pour établir cette connexion, ton
  navigateur contacte aussi des serveurs STUN de Google et de Cloudflare,
  qui voient ton adresse IP. Ne partage pas d'informations personnelles
  dans la discussion.
- **Invité** : pas de compte, ta partie reste sur l'appareil. Mais si tu
  cours en ligne, ton pseudo, tes messages et ton adresse IP sont visibles
  des autres joueurs du salon, comme pour un compte.

## Le détail

### Sur ton appareil

Partie (avec le palmarès des carrières effacées, à retirer dans la salle
des trophées), réglages, touches, replays, pseudo d'invité, jeton de session si tu
es connecté, liste de joueurs bloqués, signalements faits depuis cet
appareil, et un petit journal des dernières erreurs du jeu (jamais envoyé ;
copiable depuis Réglages → Partie si tu signales un bug). « Tout effacer » (Réglages → Partie) efface ces données locales
et te déconnecte sur cet appareil ; il n'efface **pas** ton compte ni ta
sauvegarde en ligne (ça se fait dans Mon compte → Supprimer mon compte).

### Sur le serveur (compte seulement)

Pseudo, empreintes du mot de passe et du code de secours, jetons de
session (empreintes), présence (en ligne / en course / dans un salon,
envoyée environ chaque minute ; le code du salon n'est montré qu'à tes
amis), amis et demandes, messages système, temps et fantômes envoyés aux
classements, médailles, et la copie de ta partie si tu actives l'envoi
automatique (coupé par défaut, activable dans Mon compte). Le mode
invisible (Mon compte ou Réglages → En ligne) arrête l'envoi de ta
présence et demande l'effacement de celle déjà publiée : tes amis te
voient hors ligne, et tu ne reçois plus les invitations en direct.

Le projet Supabase est **partagé avec un autre projet du même auteur**
(Trackigami) : les tables du jeu sont séparées (préfixe `ovalia_`), mais
les quotas, les pannes et la clé publique du projet sont communs.

### Discussion et autres joueurs

Salons publics : messages tout faits seulement. Salons « avec le code » :
texte libre possible — « avec le code » veut dire que quiconque a le code
ou le lien peut entrer, ce n'est pas réservé à tes amis. Un filtre masque
automatiquement les insultes connues et les coordonnées (e-mail, numéro
de téléphone), mais aucun filtre n'est parfait. Tu peux masquer la
discussion, bloquer un joueur (ses messages et invitations sont masqués
sur ton appareil) et signaler un message. Le signalement est gardé sur
ton appareil et, quand le serveur de modération sera activé, envoyé au
serveur avec le pseudo et le texte signalés.

### Mineurs

Le jeu peut intéresser des adolescents. Si tu es mineur, parles-en à un
parent ou un adulte de confiance avant de créer un compte ou de courir en
ligne, ne donne jamais ton vrai nom, ton école, ton adresse ou ton numéro
dans un pseudo ou un message, et bloque/signale tout joueur qui te met mal
à l'aise. Un parent peut demander la suppression du compte depuis
Mon compte (mot de passe requis) ; le contact de l'éditeur reste à
publier ici avant l'ouverture publique.

### Tes choix

- Jouer sans compte, et/ou sans en ligne.
- Couper l'envoi automatique de la sauvegarde (Mon compte).
- Mode invisible (Mon compte).
- Masquer la discussion, bloquer, signaler (dans le salon).
- Exporter ta partie (Réglages → Partie) : c'est aussi ta copie de
  secours. L'export ne contient ni ton compte, ni tes replays.
- Supprimer ton compte et tes données en ligne (Mon compte) ; effacer les
  données locales (Réglages → Partie → Tout effacer).

Durées de conservation et délais d'effacement côté serveur : **à fixer et
publier par l'auteur** avant ouverture publique.

---

# Privacy — what the game keeps and sends (English summary)

- **No account, no online play**: your game stays in your browser's local
  storage. Nothing is sent to a game server. The site host still sees your
  IP address when your browser downloads the game, like any website.
- **With an account**: username, a hash of your password (never the plain
  password), a hash of your rescue code, device sessions, friends, system
  messages, presence, leaderboard times/ghosts and — if auto-upload is
  on — a full copy of your save are stored on the game's server
  (Supabase). Auto-upload is **off by default**: it only turns on if you
  tick the box when creating the account or in My account. No e-mail is
  asked. No ads, no ad trackers.
- **On this device**: game, settings, keys, replays, guest name, session
  token if signed in, blocked players, reports made from this device,
  and a small log of the game's latest errors (never sent; copyable from
  Settings → Game if you report a bug).
- **Shared server project**: the Supabase project is shared with another
  project by the same author (Trackigami): the game's tables are
  separate (`ovalia_` prefix), but quotas, outages and the project's
  public key are common.
- **Online races**: other players in the room see your username, livery,
  messages and your **IP address** (peer-to-peer WebRTC). Your browser
  also contacts Google and Cloudflare STUN servers, which see your IP.
  Never share personal information in chat.
- **Guest**: no account and your save stays on the device, but online
  races still expose your username, messages and IP to the room.
- Public rooms only allow preset messages; code rooms allow free text
  (anyone with the code/link can join). A filter masks known insults and
  contact details, but no filter is perfect. You can hide chat, block a
  player and report a message. Blocking and reports are kept on this
  device; sending them to the server (so blocking also cuts friend
  requests and invitations) is prepared in the code but not enabled on
  the server yet. Invisible mode (My account or Settings → Online)
  stops presence updates and asks for the published presence to be
  cleared: friends see you offline and live invitations stop.
- If you are a minor, talk to a parent or trusted adult before creating
  an account or racing online; never share your real name, school,
  address or phone number.
- Choices: play without an account; turn off auto-upload; invisible mode
  (My account); export your save (Settings → Game; account and replays
  are not included); delete your account online (My account) and wipe
  local data (Settings → Game → Erase everything — this signs you out on
  this device and does not delete your online account or online save;
  account deletion is in My account, password required).
- Retention periods and the publisher's contact still have to be set and
  published by the author before a public launch.
