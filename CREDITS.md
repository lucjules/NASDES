# Crédits et licences tierces

Le code du jeu est sous licence MIT (voir [`LICENSE`](LICENSE) — choix à
valider par l'auteur avant publication). Les éléments ci-dessous viennent de
tiers et gardent leur propre licence ; cette page les cite tous, y compris
ceux qui ne sont pas du code.

| Élément | Usage dans le jeu | Licence / source |
|---|---|---|
| **Three.js r187** (`vendor/three.min.js`) | moteur 3D | MIT · © 2010-2025 three.js authors · threejs.org (mention en tête du fichier) |
| **Tabler Icons** | icônes des menus | MIT · © Paweł Kuna · tabler.io/icons |
| **game-icons.net** | logos des catégories, emblème | CC BY 3.0 · Lorc, Delapouite et contributeurs · game-icons.net |
| **Barlow / Barlow Condensed** (`fonts/`) | polices de caractères | SIL Open Font License 1.1 · © Jeremy Tribby · texte dans `fonts/OFL.txt` |
| **MakeHuman** (données du corps, peaux, cheveux, chaussures dans `perso/`) | personnages | CC0 (domaine public) · données prises dans le paquet npm `ara3d-data` 1.4.0, réduites par `tools/perso/fabriquer.py` (voir `docs/PERSONNAGES.md`) |
| **Supertonic 3** (Supertone) | voix enregistrées de l'ingénieur et des commentateurs (`voix/*.bin`, des MP3 concaténés) | code MIT, modèle sous licence **OpenRAIL** ; le modèle n'est pas dans le jeu, seulement les enregistrements. **À vérifier avant publication** : les conditions d'usage des sorties du modèle (voir `docs/VOIX.md`) |
| **meshoptimizer** | fabrication de `perso/` seulement, pas dans le jeu livré | MIT |

Le reste est produit par le code du jeu : sons et musique (WebAudio),
formes, textures procédurales, circuits, noms de sponsors/pilotes/écuries
(inventés, voir `docs/SPONSORS.md`). Les voix de repli éventuelles sont
celles du navigateur du joueur (synthèse vocale), pas des fichiers du jeu.

Contenus créés avec l'aide d'outils d'IA (code, textes, voix, assets) :
leur statut exact n'est pas tranché ici ; à clarifier par l'auteur avant
publication commerciale éventuelle.
