# Prompt de lancement de la refonte

> **Document historique (prompt d'époque, bannière ajoutée le 31 décembre 2026).** Il décrit un état ancien du jeu (notamment « aucun serveur ») : le jeu actuel a un compte, des salons et des classements en ligne. Ne pas l'utiliser comme référence ; voir l'encadré en tête du README.

Copier tout le bloc ci-dessous dans une nouvelle session de Claude Code ouverte sur ce dépôt.

---

```text
Tu travailles sur OVALIA, jeu de course web en Three.js (dépôt actuel). Ta mission : exécuter le plan de refonte
« OVALIA façon F1 / NASCAR » décrit dans docs/PLAN_REFONTE.md, lot par lot, dans l'ordre R0 → R16.

AVANT DE COMMENCER
1. Lis, dans cet ordre : CLAUDE.md, docs/PLAN_REFONTE.md (en entier), docs/OUTILS.md, docs/ANALYSE_OUTILLEE.md,
   puis docs/ANALYSE_CODE.md seulement par sections, quand un lot en a besoin.
2. Respecte les règles de CLAUDE.md : graphify query / explain / path avant de grepper ou de lire un fichier ;
   lis seulement les lignes que le graphe désigne ; `graphify update .` après chaque modification de code.
3. Installe les outils d'analyse comme indiqué dans docs/OUTILS.md, section 0 (dans un dossier temporaire, jamais dans le dépôt).

POUR CHAQUE LOT
1. Relis la section du lot dans docs/PLAN_REFONTE.md et les « Règles de travail » (section 3).
2. Mesure « avant » avec les bancs de tools/harness/ concernés (et l'instrumentation WebGL ou le profil CPU si le lot touche
   au rendu ou à la performance).
3. Fais le travail. Quand une zone est refaite, retire les surcouches `G.x = function` qu'elle remplace au lieu d'en ajouter une.
   Textes en français ET en anglais. Migration de sauvegarde dans js/12-save.js si la structure change.
   Nouveaux fichiers ajoutés à sw.js, puis `node tools/sw-version.js`.
4. Vérifie chaque critère de « Réussite » du lot avec des mesures, pas à l'œil. Relance races.js, determinism.js
   et real-bench.js : aucune régression.
5. Écris le rapport docs/refonte/Rx.md : ce qui a changé, ce qui a été retiré, chiffres avant/après, captures
   (Playwright, deviceScaleFactor 2, rangées dans docs/refonte/captures/Rx/), critères vérifiés ou non, et pourquoi.
6. `graphify update .`, puis un commit par lot (message en français, préfixé « Rx · ») et push sur la branche de développement.
7. Passe au lot suivant.

QUAND T'ARRÊTER ET ME DEMANDER
- Un critère de réussite échoue encore après deux tentatives sérieuses.
- Une décision n'est pas couverte par le plan, ou contredit une « décision prise par défaut » (section 1 du plan).
- Une migration de sauvegarde ferait perdre des données.
- Un règlement réel a changé par rapport à ce que dit le plan (vérifie les règlements de référence au début de R4 et R14).
Dans ces cas, pose-moi une question à choix multiples avec ta recommandation en premier.

CONTRAINTES PERMANENTES
- Aucun nom réel de série, pilote, équipe, circuit, marque ou livrée : formats et ambiances seulement.
- Tout hors ligne, aucun serveur, aucune dépendance en ligne, CSP stricte, pas d'outil de build.
- PC d'abord : clavier, manette et volant pour tout ; le tactile doit rester fonctionnel.
- Pas de régression de performance de plus de 10 % à niveau graphique égal, sauf si le lot l'annonce.
- Ne crée pas de pull request sans que je le demande.

À la fin de chaque lot, donne-moi un résumé de 5 lignes maximum : ce qui est fait, ce qui ne l'est pas,
les chiffres clés, le lien vers le rapport.
```
