# Marche à suivre commune à tous les fils

Un fil = un sujet. Plusieurs avancent en même temps, sur le même dépôt : chacun reste dans son sujet.

## Avant de coder

1. Lire `REPRISE.md`, puis dans `PLAN-21-LOTS.md` le tableau des lots et les fiches utiles, puis `REGLES-ET-PIEGES.md`.
2. Prendre l'historique complet (`git fetch --unshallow origin main`), puis sa branche de départ, notée dans « Lots pris ». Y intégrer `main` avec une fusion, jamais en réécrivant la branche. Le travail commencé est gardé.
3. Outils : `pip install --break-system-packages graphifyy` puis `graphify update .` (schéma du code, dossier ignoré par git). Le navigateur de test est déjà là.

## Pendant

- Petits lots : une pull request par morceau qui tient debout seul, pas une énorme à la fin. La première part de la pull request brouillon existante ; les suivantes, d'une branche neuve tirée de `main`.
- « Fait » veut dire vu dans le jeu : images avant et après en Hyper Max (`profile.opt.quality = 7`), regardées en entier.
- Seulement les bancs des fichiers modifiés (`node tools/harness/tout.js --modifies --par=2`), et en mode rapide. Pas de passage complet. La machine a deux cœurs et pas de carte graphique : quelques images bien choisies plutôt qu'une longue série.
- Personnages : `Perso` et `Profils` seulement. Si une chose manque dans un module d'un autre fil, l'ajouter au plus petit et le dire dans sa partie de `REPRISE.md`.

## Mettre en ligne

1. Intégrer `main`, puis `node tools/harness/statique.js`, puis `node tools/sw-version.js` si le jeu a changé.
2. Pousser et ouvrir la pull request (ou sortir l'ancienne du brouillon). Attendre que « Tout passe » soit **vert** sur l'exécution « push » de la branche ; « skipped » n'est pas vert. Si un banc échoue, corriger.
3. Avant de fusionner : vérifier qu'aucune publication « pages build and deployment » n'est en cours sur `main`. Sinon, attendre : chaque fusion annule la publication d'avant.
4. Si `main` a bougé dans les mêmes fichiers depuis le dernier vert, l'intégrer et revérifier.
5. Fusionner, puis attendre que la publication soit verte pour ce commit ou un plus récent. Alors seulement : « en ligne ».
6. Mettre à jour sa partie de « Lots pris » et la ligne de ses lots dans le tableau « Où on en est » (dans la pull request elle-même, pour éviter une fusion de plus).

## À ne pas faire sans demander

- Toucher à la base Supabase : elle sert aussi à un autre projet. Préparer le SQL dans `supabase/`, le dire, ne pas l'appliquer.
- Réécrire l'historique d'une branche, supprimer une branche ou une sauvegarde, fusionner la pull request d'un autre fil.
- Baisser un seuil ou retirer un contrôle d'un banc pour qu'il passe. Si c'est le banc qui a tort, l'expliquer dans la pull request.

## Finir

Un fil s'arrête quand tous ses lots remplissent la colonne « Quand c'est réussi » du plan. S'il doit s'arrêter avant : pousser tout, laisser la pull request en brouillon, écrire dans sa partie de `REPRISE.md` ce qui reste et la prochaine étape exacte. Dire franchement ce qui n'a pas été essayé.
