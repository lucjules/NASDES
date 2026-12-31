## graphify

If graphify-out/graph.json exists, this project has a knowledge graph there (god nodes, community structure,
cross-file relationships). The graph is NOT in the repository (git-ignored) and may be absent: in that case,
skip every graphify rule below and read the code directly.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Règle permanente : garder le schéma à jour (Graphify)
- À CHAQUE mise à jour du code, avant de conclure une tâche ou de commiter, relancer `graphify update .` SI l'outil et le graphe existent sur la machine ; sinon, le signaler sans bloquer.
- Pour comprendre une classe, une fonction ou un lien entre deux éléments, utiliser d'abord `graphify explain "X"` et `graphify path "A" "B"` avant de lire les fichiers en entier ; lire ensuite seulement les fichiers ou les lignes que le graphe désigne.
- Ne pas lire `graphify-out/GRAPH_REPORT.md` en entier (il peut faire des dizaines de Ko) : le consulter par extraits.
- Si un nœud est introuvable, vérifier si le type de fichier est pris en charge avant de conclure qu'il n'existe pas. Ici : les fichiers `js/00b-lang-en.js` et `js/17-pwa.js` n'ont donné aucun symbole, et `manifest.webmanifest` n'est pas analysé.
- Régénération manuelle : `graphify update .` (sans LLM, sans coût).

## Invariants du produit (à ne pas casser sans le dire)

- **Vie privée** : ne jamais annoncer « aucune donnée collectée » ni « aucun serveur » : comptes, présence,
  amis, classements, sauvegarde en ligne (Supabase) et courses WebRTC (IP visible des autres joueurs,
  STUN Google/Cloudflare) existent. Référence : `docs/VIE-PRIVEE.md` et l'écran Mon compte → Vie privée.
  Le public peut être mineur : chat filtré, blocage, signalement, mode invisible sont des garde-fous, pas des options décoratives.
- **Sauvegardes compatibles** : une sauvegarde d'une version connue doit rester lisible ; export/import
  honnêtes (confirmation, erreurs réelles) ; « tout effacer » local n'efface pas le compte en ligne.
- **Licences** : code MIT (`LICENSE`, choix à valider par l'auteur), tiers dans `CREDITS.md` (Three.js,
  Tabler, game-icons CC BY, Barlow OFL, MakeHuman CC0, voix Supertonic OpenRAIL à vérifier).
- **Nom OVALIA non vérifié** (marques) : ne pas le présenter comme libre ; les identifiants techniques
  (`ovalia.*`, `OVT`/`OVG`, tables `ovalia_*`) figent le nom chez les joueurs.
- **Chiffres de vitrine** : 87 circuits, 25 disciplines/catégories, Auto + 7 niveaux graphiques
  (31 décembre 2026) ; les docs datées doivent être marquées comme telles.
- **Bancs** : `node tools/harness/statique.js` (dont anti-XSS et garde-fous de confiance) doit passer ;
  `determinism.js` échoue si les courses diffèrent. Ne pas modifier `.github/workflows/` sans le propriétaire.
